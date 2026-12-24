import { createClient } from '@libsql/client';
import path from 'node:path';
import fs from 'node:fs';

// Turso client - initialized lazily when first needed
let tursoClient: ReturnType<typeof createClient> | null = null;

const getTursoClient = async (): Promise<ReturnType<typeof createClient>> => {
  if (!tursoClient) {
    const url = process.env.TURSO_DATABASE_URL;
    const authToken = process.env.TURSO_AUTH_TOKEN;

    if (!url || !authToken) {
      throw new Error('TURSO_DATABASE_URL and TURSO_AUTH_TOKEN environment variables are required');
    }

    tursoClient = createClient({ url, authToken });
  }
  return tursoClient;
};

// Helper: execute a SQL statement and return rows
const dbExec = async (sql: string, args: readonly any[] = []): Promise<{ rows: any[]; lastInsertRowid: number | undefined; rowsAffected: number }> => {
  const client = await getTursoClient();
  const result = await client.execute({ sql, args });
  return {
    rows: result.rows || [],
    lastInsertRowid: result.lastInsertRowid,
    rowsAffected: result.rowsAffected ?? result.rows?.length ?? 0,
  };
};

// Helper: execute SQL that doesn't return rows (INSERT, UPDATE, DELETE, CREATE TABLE, etc.)
const dbExecNoResult = async (sql: string, args: readonly any[] = []): Promise<{ lastInsertRowid: number | undefined; rowsAffected: number }> => {
  const client = await getTursoClient();
  const result = await client.execute({ sql, args });
  return {
    lastInsertRowid: result.lastInsertRowid,
    rowsAffected: result.rowsAffected ?? 0,
  };
};

// Transaction helper
const dbTransaction = async <T>(fn: (tx: TursoTransaction) => Promise<T>): Promise<T> => {
  const client = await getTursoClient();
  const tx = await client.transaction('write');
  try {
    const result = await fn(tx);
    await tx.commit();
    return result;
  } catch (e) {
    await tx.rollback();
    throw e;
  }
};

interface TursoTransaction {
  execute: (sql: string, args?: readonly any[]) => Promise<{ rows: any[]; lastInsertRowid: number | undefined; rowsAffected: number }>;
  rollback: () => Promise<void>;
  commit: () => Promise<void>;
}

// Export types that the rest of the code expects
export type { ArchiveProfile, StrainCluster, ArchivePlate, ProceduralMotif } from '../src/data/reformasiArchive.ts';

// ============================================================
// Database structure and initialization
// ============================================================

const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

// Ensure uploads directory exists (needed for file uploads)
export const ensureUploadsDir = async (): Promise<void> => {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
};

// ============================================================
// Core database functions (all async)
// ============================================================

export const closeDb = async (): Promise<void> => {
  // Turso client doesn't need explicit closing, but we keep the interface for compatibility
  tursoClient = null;
};

export const getDb = async (): Promise<ReturnType<typeof createClient>> => {
  return getTursoClient();
};

// ============================================================
// Archive profile functions
// ============================================================

export const getArchiveProfile = async (): Promise<ArchiveProfile> => {
  const db = await getDb();
  const row = await db.execute({
    sql: 'SELECT * FROM archive_settings WHERE id = 1',
  });
  const rows = row.rows as ArchiveSettingsRow[] | undefined;
  if (!rows || rows.length === 0) return DEFAULT_ARCHIVE_PROFILE;
  return mapSettingsRow(rows[0]);
};

export const updateArchiveProfile = async (input: ArchiveProfile): Promise<ArchiveProfile> => {
  const prev = await getArchiveProfile();

  await dbExecNoResult(`
    UPDATE archive_settings
    SET site_title = ?,
        subtitle_en = ?,
        subtitle_id = ?,
        curator_name = ?,
        source_credit_en = ?,
        source_credit_id = ?,
        about_lead_en = ?,
        about_lead_id = ?,
        about_body_en = ?,
        about_body_id = ?,
        span_start = ?,
        span_end = ?,
        default_year = ?,
        milestones_json = ?,
        updated_at = datetime('now')
    WHERE id = 1
  `, [
    input.siteTitle,
    input.subtitleEn,
    input.subtitleId,
    input.curatorName,
    input.sourceCreditEn,
    input.sourceCreditId,
    input.aboutLeadEn,
    input.aboutLeadId,
    input.aboutBodyEn,
    input.aboutBodyId,
    input.spanStart,
    input.spanEnd,
    input.defaultYear,
    JSON.stringify(input.milestones),
  ]);

  if (prev.spanStart !== input.spanStart || prev.spanEnd !== input.spanEnd) {
    const span = Math.max(1, input.spanEnd - input.spanStart);
    const rows = await dbExec(`
      SELECT id, peak_year, positions_json FROM clusters
    `);
    for (const row of rows.rows) {
      const positions = JSON.parse(row.positions_json) as StrainCluster['positions'];
      const norm = Math.max(0, Math.min(1, (row.peak_year - input.spanStart) / span));
      positions.timeline[0] = Number((-5 + norm * 10).toFixed(2));
      await dbExecNoResult(`
        UPDATE clusters SET positions_json = ? WHERE id = ?
      `, [JSON.stringify(positions), row.id]);
    }
  }

  return getArchiveProfile();
};

// ============================================================
// Cluster functions
// ============================================================

export const listClusters = async (): Promise<StrainCluster[]> => {
  const rows = await dbExec(`
    SELECT * FROM clusters ORDER BY idx ASC
  `);
  return rows.rows.map(mapClusterRow);
};

export const getClusterById = async (id: string): Promise<StrainCluster | null> => {
  const rows = await dbExec(`
    SELECT * FROM clusters WHERE id = ?
  `, [id]);
  if (!rows.rows || rows.rows.length === 0) return null;
  return mapClusterRow(rows.rows[0]);
};

export const createClusterRecord = async (input: CreateClusterInput): Promise<StrainCluster> => {
  const db = await getDb();
  const profile = await getArchiveProfile();
  const maxRow = await dbExec(`
    SELECT COALESCE(MAX(idx), 0) AS maxIdx FROM clusters
  `);
  const nextIdx = (maxRow.rows[0]?.maxIdx ?? 0) + 1;

  const positions = generateLayoutPositions(
    nextIdx,
    input.peakYear,
    profile.spanStart,
    profile.spanEnd
  );
  const persistence = input.persistenceCurve ??
    buildDefaultPersistenceCurve(input.peakYear, profile.spanStart, profile.spanEnd);

  const sheetCount = Math.max(0, input.sheetCount ?? 0);
  const radius = Math.max(1.0, Math.min(2.4, input.radius ?? 1.5));
  const tileStart = ((nextIdx - 1) * 6) % 92;
  const tileEnd = Math.min(99, tileStart + 7);

  await dbExecNoResult(`
    INSERT INTO clusters (
      id, idx, archive_label, archive_title, machine_label,
      sheet_count, dated_count, undated_count, peak_year, origin_city,
      summary, taxonomy_divergence, radius,
      positions_json, persistence_json, connections_json, atlas_range_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    input.id,
    nextIdx,
    input.archiveLabel,
    input.archiveTitle,
    input.machineLabel,
    sheetCount,
    sheetCount,
    0,
    input.peakYear,
    input.originCity,
    input.summary,
    input.taxonomyDivergence,
    radius,
    JSON.stringify(positions),
    JSON.stringify(persistence),
    JSON.stringify(input.connections ?? []),
    JSON.stringify([tileStart, tileEnd]),
  ]);

  return getClusterById(input.id)!;
};

export const updateClusterRecord = async (id: string, input: UpdateClusterInput): Promise<StrainCluster | null> => {
  const existing = await getClusterById(id);
  if (!existing) return null;

  const profile = await getArchiveProfile();
  const nextSheetCount = typeof input.sheetCount === 'number' && Number.isFinite(input.sheetCount)
    ? Math.max(0, Math.round(input.sheetCount))
    : existing.sheetCount;
  const nextRadius = typeof input.radius === 'number' && Number.isFinite(input.radius)
    ? Math.max(1.0, Math.min(2.4, input.radius))
    : existing.radius;
  const nextConnections = Array.isArray(input.connections)
    ? input.connections.filter((cid) => cid !== id)
    : existing.connections;

  const nextPositions = {
    archive: existing.positions.archive,
    machine: existing.positions.machine,
    timeline: [...existing.positions.timeline] as [number, number, number],
  };
  if (input.peakYear !== existing.peakYear) {
    const span = Math.max(1, profile.spanEnd - profile.spanStart);
    const norm = Math.max(0, Math.min(1, (input.peakYear - profile.spanStart) / span));
    nextPositions.timeline[0] = Number((-5 + norm * 10).toFixed(2));
  }

  const curveKeys = Object.keys(existing.persistenceCurve).map(Number).filter(Number.isFinite);
  const curveMin = curveKeys.length > 0 ? Math.min(...curveKeys) : profile.spanStart;
  const curveMax = curveKeys.length > 0 ? Math.max(...curveKeys) : profile.spanEnd;
  const shouldRebuildCurve =
    curveKeys.length === 0 ||
    input.peakYear < curveMin ||
    input.peakYear > curveMax ||
    curveMax < profile.spanStart ||
    curveMin > profile.spanEnd;

  const nextPersistence = shouldRebuildCurve
    ? buildDefaultPersistenceCurve(input.peakYear, profile.spanStart, profile.spanEnd)
    : existing.persistenceCurve;

  await dbExecNoResult(`
    UPDATE clusters
    SET archive_label = ?,
        archive_title = ?,
        machine_label = ?,
        origin_city = ?,
        peak_year = ?,
        summary = ?,
        taxonomy_divergence = ?,
        sheet_count = ?,
        radius = ?,
        positions_json = ?,
        persistence_json = ?,
        connections_json = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `, [
    input.archiveLabel,
    input.archiveTitle,
    input.machineLabel,
    input.originCity,
    input.peakYear,
    input.summary,
    input.taxonomyDivergence,
    nextSheetCount,
    nextRadius,
    JSON.stringify(nextPositions),
    JSON.stringify(nextPersistence),
    JSON.stringify(nextConnections),
    id,
  ]);

  return getClusterById(id);
};

export const deleteClusterRecord = async (id: string): Promise<boolean> => {
  const existing = await getClusterById(id);
  if (!existing) return false;

  // Clean dangling filament references in other clusters
  const others = (await listClusters()).filter((c) => c.id !== id && c.connections.includes(id));
  const updateConn = await dbExecNoResult;
  for (const c of others) {
    // Need to update connections - use raw exec
    const { rows: otherRows } = await dbExec(`
      SELECT connections_json FROM clusters WHERE id = ?
    `, [c.id]);
    const otherConnections = JSON.parse(otherRows[0].connections_json);
    const filtered = otherConnections.filter((cid: string) => cid !== id);
    await dbExecNoResult(`
      UPDATE clusters SET connections_json = ? WHERE id = ?
    `, [JSON.stringify(filtered), c.id]);
  }

  await dbExecNoResult(`DELETE FROM clusters WHERE id = ?`, [id]);
  return true;
};

// ============================================================
// Plate functions
// ============================================================

export const listPlates = async (clusterId?: string): Promise<ArchivePlate[]> => {
  const sql = clusterId
    ? `SELECT * FROM plates WHERE cluster_id = ? ORDER BY COALESCE(year, 9999) ASC, COALESCE(month, 13) ASC, catalog_code ASC`
    : `SELECT * FROM plates ORDER BY COALESCE(year, 9999) ASC, COALESCE(month, 13) ASC, catalog_code ASC`;
  const rows = await dbExec(sql, clusterId ? [clusterId] : []);
  return rows.rows.map(mapPlateRow);
};

export const getPlateById = async (id: string): Promise<ArchivePlate | null> => {
  const rows = await dbExec(`SELECT * FROM plates WHERE id = ?`, [id]);
  if (!rows.rows || rows.rows.length === 0) return null;
  return mapPlateRow(rows.rows[0]);
};

export const createPlateRecord = async (id: string, input: PlateInput): Promise<ArchivePlate> => {
  await dbExecNoResult(`
    INSERT INTO plates (
      id, cluster_id, catalog_code, title, slogan_id, slogan_en,
      year, month, dated, city, collective, medium, dimensions,
      repository, rights_uri, source_url, description, image_path, procedural_motif, accent_ink
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    id,
    input.clusterId,
    input.catalogCode,
    input.title,
    input.sloganId,
    input.sloganEn,
    input.year ?? null,
    input.month ?? null,
    input.dated ? 1 : 0,
    input.city,
    input.collective,
    input.medium,
    input.dimensions,
    input.repository,
    input.rightsUri ?? inferDefaultRightsUri(input.repository),
    input.sourceUrl ?? null,
    input.description,
    input.imagePath ?? null,
    input.proceduralMotif,
    input.accentInk,
  ]);

  // Update cluster counts
  const datedFlag = input.dated ? 1 : 0;
  const undatedFlag = input.dated ? 0 : 1;
  await dbExecNoResult(`
    UPDATE clusters
    SET sheet_count = sheet_count + 1,
        dated_count = dated_count + ?,
        undated_count = undated_count + ?,
        updated_at = datetime('now')
    WHERE id = ?
  `, [datedFlag, undatedFlag, input.clusterId]);

  return getPlateById(id)!;
};

export const updatePlateRecord = async (id: string, input: PlateInput): Promise<ArchivePlate | null> => {
  const existing = await getPlateById(id);
  if (!existing) return null;

  await dbExecNoResult(`
    UPDATE plates
    SET cluster_id = ?,
        catalog_code = ?,
        title = ?,
        slogan_id = ?,
        slogan_en = ?,
        year = ?,
        month = ?,
        dated = ?,
        city = ?,
        collective = ?,
        medium = ?,
        dimensions = ?,
        repository = ?,
        rights_uri = ?,
        source_url = ?,
        description = ?,
        image_path = ?,
        procedural_motif = ?,
        accent_ink = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `, [
    input.clusterId,
    input.catalogCode,
    input.title,
    input.sloganId,
    input.sloganEn,
    input.year ?? null,
    input.month ?? null,
    input.dated ? 1 : 0,
    input.city,
    input.collective,
    input.medium,
    input.dimensions,
    input.repository,
    input.rightsUri ?? inferDefaultRightsUri(input.repository),
    input.sourceUrl ?? null,
    input.description,
    input.imagePath ?? null,
    input.proceduralMotif,
    input.accentInk,
    id,
  ]);

  // Update cluster counts if changed
  if (existing.clusterId !== input.clusterId || existing.dated !== input.dated) {
    const oldDatedFlag = existing.dated ? 1 : 0;
    const oldUndatedFlag = existing.dated ? 0 : 1;
    const newDatedFlag = input.dated ? 1 : 0;
    const newUndatedFlag = input.dated ? 0 : 1;

    // Decrement old cluster
    await dbExecNoResult(`
      UPDATE clusters
      SET sheet_count = MAX(0, sheet_count - 1),
          dated_count = MAX(0, dated_count - ?),
          undated_count = MAX(0, undated_count - ?)
      WHERE id = ?
    `, [oldDatedFlag, oldUndatedFlag, existing.clusterId]);

    // Increment new cluster
    await dbExecNoResult(`
      UPDATE clusters
      SET sheet_count = sheet_count + 1,
          dated_count = dated_count + ?,
          undated_count = undated_count + ?
      WHERE id = ?
    `, [newDatedFlag, newUndatedFlag, input.clusterId]);
  }

  return getPlateById(id);
};

export const deletePlateRecord = async (id: string): Promise<boolean> => {
  const existing = await getPlateById(id);
  if (!existing) return false;

  await dbExecNoResult(`DELETE FROM plates WHERE id = ?`, [id]);

  // Update cluster counts
  const datedFlag = existing.dated ? 1 : 0;
  const undatedFlag = existing.dated ? 0 : 1;
  await dbExecNoResult(`
    UPDATE clusters
    SET sheet_count = MAX(0, sheet_count - 1),
        dated_count = MAX(0, dated_count - ?),
        undated_count = MAX(0, undated_count - ?)
    WHERE id = ?
  `, [datedFlag, undatedFlag, existing.clusterId]);

  return true;
};

// ============================================================
// Archive collection replacement
// ============================================================

export const replaceArchiveCollection = async (
  profile: ArchiveProfile,
  clusters: StrainCluster[],
  plates: ArchivePlate[]
): Promise<void> => {
  // Delete all existing data
  await dbExecNoResult(`DELETE FROM plates`);
  await dbExecNoResult(`DELETE FROM clusters`);

  // Insert all clusters
  for (const c of clusters) {
    const positions = generateLayoutPositions(
      c.index,
      c.peakYear,
      profile.spanStart,
      profile.spanEnd
    );
    const persistence = c.persistenceCurve || buildDefaultPersistenceCurve(c.peakYear, profile.spanStart, profile.spanEnd);
    const tileStart = ((c.index - 1) * 6) % 92;
    const tileEnd = Math.min(99, tileStart + 7);

    await dbExecNoResult(`
      INSERT INTO clusters (
        id, idx, archive_label, archive_title, machine_label,
        sheet_count, dated_count, undated_count, peak_year, origin_city,
        summary, taxonomy_divergence, radius,
        positions_json, persistence_json, connections_json, atlas_range_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      c.id,
      c.index,
      c.archiveLabel,
      c.archiveTitle,
      c.machineLabel,
      c.sheetCount,
      c.datedCount,
      c.undatedCount,
      c.peakYear,
      c.originCity,
      c.summary,
      c.taxonomyDivergence,
      c.radius,
      JSON.stringify(positions),
      JSON.stringify(persistence),
      JSON.stringify(c.connections),
      JSON.stringify([tileStart, tileEnd]),
    ]);
  }

  // Insert all plates
  for (const p of plates) {
    const datedFlag = p.dated ? 1 : 0;
    const undatedFlag = p.dated ? 0 : 1;

    await dbExecNoResult(`
      INSERT INTO plates (
        id, cluster_id, catalog_code, title, slogan_id, slogan_en,
        year, month, dated, city, collective, medium, dimensions,
        repository, rights_uri, source_url, description, image_path, procedural_motif, accent_ink
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      p.id,
      p.clusterId,
      p.catalogCode,
      p.title,
      p.sloganId,
      p.sloganEn,
      p.year ?? null,
      p.month ?? null,
      datedFlag,
      p.city,
      p.collective,
      p.medium,
      p.dimensions,
      p.repository,
      p.rightsUri ?? inferDefaultRightsUri(p.repository),
      p.sourceUrl ?? null,
      p.description,
      p.imagePath ?? null,
      p.proceduralMotif,
      p.accentInk,
    ]);

    // Update cluster count
    const targetCluster = clusters.find(c => c.id === p.clusterId);
    if (targetCluster) {
      await dbExecNoResult(`
        UPDATE clusters
        SET sheet_count = sheet_count + 1,
            dated_count = dated_count + ?,
            undated_count = undated_count + ?
        WHERE id = ?
      `, [datedFlag, undatedFlag, p.clusterId]);
    }
  }
};

// ============================================================
// Summary function
// ============================================================

export const getArchiveSummaryFromDb = async (): Promise<{
  totalSheets: number;
  datedSheets: number;
  undatedSheets: number;
  clusterCount: number;
  spanStart: number;
  spanEnd: number;
}> => {
  const clusterRows = await dbExec(`
    SELECT id FROM clusters
  `);
  const clusterCount = clusterRows.rows.length;

  const plateRows = await dbExec(`
    SELECT COUNT(*) AS total, 
           COALESCE(SUM(CASE WHEN dated = 1 THEN 1 ELSE 0 END), 0) AS dated,
           COALESCE(SUM(CASE WHEN dated = 0 THEN 1 ELSE 0 END), 0) AS undated
    FROM plates
  `);
  const totalSheets = plateRows.rows[0]?.total ?? 0;
  const datedSheets = plateRows.rows[0]?.dated ?? 0;
  const undatedSheets = plateRows.rows[0]?.undated ?? 0;

  const profile = await getArchiveProfile();
  return {
    totalSheets,
    datedSheets,
    undatedSheets,
    clusterCount,
    spanStart: profile.spanStart,
    spanEnd: profile.spanEnd,
  };
};

// ============================================================
// Migration / schema helpers (adapted for Turso)
// ============================================================

// Map database rows to domain types

function mapClusterRow(row: { id: string; idx: number; archive_label: string; archive_title: string; machine_label: string; sheet_count: number; dated_count: number; undated_count: number; peak_year: number; origin_city: string; summary: string; taxonomy_divergence: string; radius: number; positions_json: string; persistence_json: string; connections_json: string; atlas_range_json: string }): StrainCluster {
  return {
    id: row.id,
    index: row.idx,
    archiveLabel: row.archive_label,
    archiveTitle: row.archive_title,
    machineLabel: row.machine_label,
    sheetCount: row.sheet_count,
    datedCount: row.dated_count,
    undatedCount: row.undated_count,
    peakYear: row.peak_year,
    originCity: row.origin_city,
    summary: row.summary,
    taxonomyDivergence: row.taxonomy_divergence,
    radius: row.radius,
    positions: JSON.parse(row.positions_json),
    persistenceCurve: JSON.parse(row.persistence_json),
    connections: JSON.parse(row.connections_json),
    atlasTileRange: JSON.parse(row.atlas_range_json),
  };
}

function mapPlateRow(row: { id: string; cluster_id: string; catalog_code: string; title: string; slogan_id: string; slogan_en: string; year: number | null; month: number | null; dated: number; city: string; collective: string; medium: string; dimensions: string; repository: string; rights_uri: string | null; source_url: string | null; description: string; image_path: string | null; procedural_motif: string; accent_ink: string }): ArchivePlate {
  return {
    id: row.id,
    clusterId: row.cluster_id,
    catalogCode: row.catalog_code,
    title: row.title,
    sloganId: row.slogan_id,
    sloganEn: row.slogan_en,
    year: row.year ?? null,
    month: row.month ?? null,
    dated: row.dated === 1,
    city: row.city,
    collective: row.collective,
    medium: row.medium,
    dimensions: row.dimensions,
    repository: row.repository,
    rightsUri: row.rights_uri ?? inferDefaultRightsUri(row.repository),
    sourceUrl: row.source_url ?? undefined,
    description: row.description,
    imagePath: row.image_path ?? undefined,
    proceduralMotif: row.procedural_motif as ProceduralMotif,
    accentInk: row.accent_ink as ArchivePlate['accentInk'],
  };
}

function mapSettingsRow(row: { id: number; site_title: string; subtitle_en: string; subtitle_id: string; curator_name: string; source_credit_en: string; source_credit_id: string; about_lead_en: string; about_lead_id: string; about_body_en: string; about_body_id: string; span_start: number; span_end: number; default_year: number; milestones_json: string }): ArchiveProfile {
  let milestones: TimelineMilestone[] = DEFAULT_ARCHIVE_PROFILE.milestones;
  try {
    const parsed = JSON.parse(row.milestones_json);
    if (Array.isArray(parsed) && parsed.length > 0) {
      milestones = parsed;
    }
  } catch {
    // Fallback cleanly to default milestones
  }
  return {
    siteTitle: row.site_title,
    subtitleEn: row.subtitle_en,
    subtitleId: row.subtitle_id,
    curatorName: row.curator_name,
    sourceCreditEn: row.source_credit_en,
    sourceCreditId: row.source_credit_id,
    aboutLeadEn: row.about_lead_en,
    aboutLeadId: row.about_lead_id,
    aboutBodyEn: row.about_body_en,
    aboutBodyId: row.about_body_id,
    spanStart: row.span_start,
    spanEnd: row.span_end,
    defaultYear: row.default_year,
    milestones,
  };
}

// ============================================================
// Schema migration helpers (Turso-adapted)
// ============================================================

// Ensure tables exist - called on first connect
export const initDbSchema = async (): Promise<void> => {
  await dbExecNoResult(`
    PRAGMA foreign_keys = ON;
  `);

  // Create tables if not exist
  await dbExecNoResult(`
    CREATE TABLE IF NOT EXISTS clusters (
      id TEXT PRIMARY KEY,
      idx INTEGER NOT NULL UNIQUE,
      archive_label TEXT NOT NULL,
      archive_title TEXT NOT NULL,
      machine_label TEXT NOT NULL,
      sheet_count INTEGER NOT NULL DEFAULT 0,
      dated_count INTEGER NOT NULL DEFAULT 0,
      undated_count INTEGER NOT NULL DEFAULT 0,
      peak_year INTEGER NOT NULL,
      origin_city TEXT NOT NULL,
      summary TEXT NOT NULL,
      taxonomy_divergence TEXT NOT NULL,
      radius REAL NOT NULL DEFAULT 1.5,
      positions_json TEXT NOT NULL,
      persistence_json TEXT NOT NULL,
      connections_json TEXT NOT NULL,
      atlas_range_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  await dbExecNoResult(`
    CREATE TABLE IF NOT EXISTS plates (
      id TEXT PRIMARY KEY,
      cluster_id TEXT NOT NULL,
      catalog_code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      slogan_id TEXT NOT NULL,
      slogan_en TEXT NOT NULL,
      year INTEGER,
      month INTEGER,
      dated INTEGER NOT NULL DEFAULT 1,
      city TEXT NOT NULL,
      collective TEXT NOT NULL,
      medium TEXT NOT NULL,
      dimensions TEXT NOT NULL,
      repository TEXT NOT NULL,
      rights_uri TEXT,
      source_url TEXT,
      description TEXT NOT NULL,
      image_path TEXT,
      procedural_motif TEXT NOT NULL DEFAULT 'barricade',
      accent_ink TEXT NOT NULL DEFAULT 'crimson',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (cluster_id) REFERENCES clusters(id) ON DELETE CASCADE
    );
  `);

  await dbExecNoResult(`
    CREATE TABLE IF NOT EXISTS archive_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      site_title TEXT NOT NULL,
      subtitle_en TEXT NOT NULL,
      subtitle_id TEXT NOT NULL,
      curator_name TEXT NOT NULL,
      source_credit_en TEXT NOT NULL,
      source_credit_id TEXT NOT NULL,
      about_lead_en TEXT NOT NULL,
      about_lead_id TEXT NOT NULL,
      about_body_en TEXT NOT NULL,
      about_body_id TEXT NOT NULL,
      span_start INTEGER NOT NULL DEFAULT 1945,
      span_end INTEGER NOT NULL DEFAULT 1950,
      default_year INTEGER NOT NULL DEFAULT 1945,
      milestones_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  await dbExecNoResult(`
    CREATE TABLE IF NOT EXISTS admin_credentials (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      username TEXT NOT NULL UNIQUE,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  await dbExecNoResult(`
    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Create indexes
  await dbExecNoResult(`
    CREATE INDEX IF NOT EXISTS idx_plates_cluster_id ON plates(cluster_id);
  `);

  await dbExecNoResult(`
    CREATE INDEX IF NOT EXISTS idx_plates_year ON plates(year);
  `);

  await dbExecNoResult(`
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON admin_sessions(expires_at);
  `);
};

// Export the Turso client type for use elsewhere if needed
export type { ReturnType of typeof createClient } from '@libsql/client';

// Keep inferDefaultRightsUri available
export { inferDefaultRightsUri };

// Export type references needed by other modules
export type ArchiveSettingsRow = {
  id: number;
  site_title: string;
  subtitle_en: string;
  subtitle_id: string;
  curator_name: string;
  source_credit_en: string;
  source_credit_id: string;
  about_lead_en: string;
  about_lead_id: string;
  about_body_en: string;
  about_body_id: string;
  span_start: number;
  span_end: number;
  default_year: number;
  milestones_json: string;
};

export type TimelineMilestone = {
  year: number;
  label: string;
  labelId?: string;
  context: string;
  contextId?: string;
};