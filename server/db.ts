import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  ARCHIVE_PLATES,
  DEFAULT_ARCHIVE_PROFILE,
  STRAIN_CLUSTERS,
  inferDefaultRightsUri,
} from '../src/data/reformasiArchive.ts';
import type {
  ArchivePlate,
  ArchiveProfile,
  ProceduralMotif,
  StrainCluster,
  TimelineMilestone,
} from '../src/data/reformasiArchive.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'spora98.sqlite');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

let dbInstance: DatabaseSync | null = null;

interface ClusterRow {
  id: string;
  idx: number;
  archive_label: string;
  archive_title: string;
  machine_label: string;
  sheet_count: number;
  dated_count: number;
  undated_count: number;
  peak_year: number;
  origin_city: string;
  summary: string;
  taxonomy_divergence: string;
  radius: number;
  positions_json: string;
  persistence_json: string;
  connections_json: string;
  atlas_range_json: string;
}

interface PlateRow {
  id: string;
  cluster_id: string;
  catalog_code: string;
  title: string;
  slogan_id: string;
  slogan_en: string;
  year: number | null;
  month: number | null;
  dated: number;
  city: string;
  collective: string;
  medium: string;
  dimensions: string;
  repository: string;
  rights_uri: string | null;
  source_url: string | null;
  description: string;
  image_path: string | null;
  procedural_motif: string;
  accent_ink: string;
}

interface ArchiveSettingsRow {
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
}

export function closeDb(): void {
  if (!dbInstance) return;
  try {
    dbInstance.close();
  } catch {
    // Ignore close errors during shutdown
  } finally {
    dbInstance = null;
  }
}

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);

  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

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

    CREATE TABLE IF NOT EXISTS admin_credentials (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      username TEXT NOT NULL UNIQUE,
      password_salt TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token_hash TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_plates_cluster_id ON plates(cluster_id);
    CREATE INDEX IF NOT EXISTS idx_plates_year ON plates(year);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires ON admin_sessions(expires_at);
  `);

  ensurePlateSchemaMigrations(db);
  seedIfEmpty(db);
  seedSettingsIfEmpty(db);
  dbInstance = db;
  upgradeDefaultShowcaseIfUnmodified(db);
  syncWikimediaCollectionOnStarterDb(db);
  syncInstitutionalSourcesOnStarterDb(db);
  pruneRedundantStarterPlatesOnStarterDb(db);
  reconcileStarterClusterCountsFromPlates(db);
  return db;
}

function ensurePlateSchemaMigrations(db: DatabaseSync): void {
  const cols = db.prepare('PRAGMA table_info(plates)').all() as Array<{
    name: string;
    notnull: number;
  }>;
  const yearCol = cols.find((c) => c.name === 'year');
  const monthCol = cols.find((c) => c.name === 'month');
  const sourceUrlCol = cols.find((c) => c.name === 'source_url');
  const rightsUriCol = cols.find((c) => c.name === 'rights_uri');

  if (!monthCol || (yearCol && yearCol.notnull === 1)) {
    const hasMonth = Boolean(monthCol);
    const hasSourceUrl = Boolean(sourceUrlCol);
    const hasRightsUri = Boolean(rightsUriCol);
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec('BEGIN;');
    try {
      db.exec(`
        CREATE TABLE plates_migrated (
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

        INSERT INTO plates_migrated (
          id, cluster_id, catalog_code, title, slogan_id, slogan_en,
          year, month, dated, city, collective, medium, dimensions,
          repository, rights_uri, source_url, description, image_path, procedural_motif, accent_ink,
          created_at, updated_at
        )
        SELECT
          id, cluster_id, catalog_code, title, slogan_id, slogan_en,
          year, ${hasMonth ? 'month' : 'NULL'}, dated, city, collective, medium, dimensions,
          repository, ${hasRightsUri ? 'rights_uri' : 'NULL'}, ${hasSourceUrl ? 'source_url' : 'NULL'}, description, image_path, procedural_motif, accent_ink,
          created_at, updated_at
        FROM plates;

        DROP TABLE plates;
        ALTER TABLE plates_migrated RENAME TO plates;
        CREATE INDEX IF NOT EXISTS idx_plates_cluster_id ON plates(cluster_id);
        CREATE INDEX IF NOT EXISTS idx_plates_year ON plates(year);
        CREATE INDEX IF NOT EXISTS idx_plates_month ON plates(month);
      `);
      db.exec('COMMIT;');
    } catch (err) {
      db.exec('ROLLBACK;');
      db.exec('PRAGMA foreign_keys = ON;');
      throw err;
    }
    db.exec('PRAGMA foreign_keys = ON;');

    // Backfill verified historical months on starter SPORA 45 plates if newly migrated
    const stmt = db.prepare(
      'UPDATE plates SET year = ?, month = ? WHERE id = ? AND month IS NULL'
    );
    for (const p of ARCHIVE_PLATES) {
      if (p.month != null) {
        stmt.run(p.year, p.month, p.id);
      }
    }
  } else {
    db.exec('CREATE INDEX IF NOT EXISTS idx_plates_month ON plates(month);');
  }

  // Safely add and backfill source_url and rights_uri columns on pre-existing databases
  const updatedCols = db.prepare('PRAGMA table_info(plates)').all() as Array<{ name: string }>;
  if (!updatedCols.some((c) => c.name === 'source_url')) {
    db.exec('ALTER TABLE plates ADD COLUMN source_url TEXT;');
  }
  if (!updatedCols.some((c) => c.name === 'rights_uri')) {
    db.exec('ALTER TABLE plates ADD COLUMN rights_uri TEXT;');
  }

  if (!sourceUrlCol) {
    const backfillUrl = db.prepare(
      "UPDATE plates SET source_url = ? WHERE id = ? AND (source_url IS NULL OR source_url = '')"
    );
    for (const p of ARCHIVE_PLATES) {
      if (p.sourceUrl) {
        backfillUrl.run(p.sourceUrl, p.id);
      }
    }
  }

  const missingRightsRows = db
    .prepare("SELECT id, repository FROM plates WHERE rights_uri IS NULL OR rights_uri = ''")
    .all() as Array<{ id: string; repository: string }>;
  if (missingRightsRows.length > 0) {
    const starterById = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));
    const updateRights = db.prepare('UPDATE plates SET rights_uri = ? WHERE id = ?');
    for (const row of missingRightsRows) {
      const starter = starterById.get(row.id);
      const uri = starter?.rightsUri ?? inferDefaultRightsUri(row.repository);
      updateRights.run(uri, row.id);
    }
  }
}

/**
 * Automatically upgrades an untouched legacy SPORA 98 seed database to the SPORA 45
 * (1945 Independence Era) default showcase, while strictly preserving any user-customized
 * collection, Blank Starter Archive, or uploaded plates.
 */
function upgradeDefaultShowcaseIfUnmodified(db: DatabaseSync): void {
  const settings = db
    .prepare('SELECT site_title FROM archive_settings WHERE id = 1')
    .get() as { site_title: string } | undefined;
  if (!settings || settings.site_title !== 'SPORA 98') return;

  const hasLegacyCluster = db
    .prepare("SELECT COUNT(*) AS count FROM clusters WHERE id = 'barikade'")
    .get() as { count: number };
  if (!hasLegacyCluster || hasLegacyCluster.count === 0) return;

  const customUploads = db
    .prepare("SELECT COUNT(*) AS count FROM plates WHERE image_path LIKE '/uploads/%'")
    .get() as { count: number };
  if (customUploads && customUploads.count > 0) return;

  replaceArchiveCollection(DEFAULT_ARCHIVE_PROFILE, STRAIN_CLUSTERS, ARCHIVE_PLATES);
}

const SWAPPED_STARTER_PLATE_IDS = new Set([
  'plate-proklamasi-03',
  'plate-republik-01',
  'plate-republik-02',
  'plate-boeroeh-01',
  'plate-boeroeh-02',
  'plate-pengumuman-01',
  'plate-satire-01',
  'plate-kontra-01',
  'plate-kontra-02',
]);

/**
 * Idempotently enriches an existing SPORA 45 starter database with all 39 posters
 * harvested from Wikimedia Commons Category:Posters_in_the_Indonesian_Revolution,
 * upgrading the 9 overlapping starter records only if they still reference legacy
 * placeholder .avif paths and inserting missing Wikimedia entries without altering
 * curator uploads or custom-edited records.
 */
function syncWikimediaCollectionOnStarterDb(db: DatabaseSync): void {
  const settings = db
    .prepare('SELECT site_title, source_credit_en, about_lead_en, about_body_en FROM archive_settings WHERE id = 1')
    .get() as
    | {
        site_title: string;
        source_credit_en: string;
        about_lead_en: string;
        about_body_en: string;
      }
    | undefined;
  if (!settings || settings.site_title !== 'SPORA 45') return;

  const clusterRows = db.prepare('SELECT id FROM clusters').all() as Array<{ id: string }>;
  const existingClusterIds = new Set(clusterRows.map((r) => r.id));
  if (!existingClusterIds.has('proklamasi-merdeka')) return;

  const existingPlates = db
    .prepare('SELECT id, catalog_code, image_path FROM plates')
    .all() as Array<{ id: string; catalog_code: string; image_path: string | null }>;
  const existingById = new Map(existingPlates.map((p) => [p.id, p]));
  const usedCatalogCodes = new Set(existingPlates.map((p) => p.catalog_code));

  const starterPlatesById = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

  const needsSwapUpgrade = Array.from(SWAPPED_STARTER_PLATE_IDS).some((id) => {
    const existing = existingById.get(id);
    const target = starterPlatesById.get(id);
    return (
      Boolean(existing) &&
      Boolean(target?.imagePath) &&
      typeof existing?.image_path === 'string' &&
      existing.image_path.startsWith('/src/assets/images/indep1945_') &&
      existing.image_path !== target?.imagePath
    );
  });

  const missingPlates = ARCHIVE_PLATES.filter(
    (p) => !existingById.has(p.id) && existingClusterIds.has(p.clusterId)
  );

  const needsCreditSync =
    settings.source_credit_en ===
    'Public Domain & CC0: Nationaal Archief, Leiden University Libraries (UBL/NIOD), Rijksmuseum & Perpusnas RI';

  if (!needsSwapUpgrade && missingPlates.length === 0 && !needsCreditSync) {
    return;
  }

  const updateSwappedPlate = db.prepare(`
    UPDATE plates
    SET catalog_code = ?,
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
  `);

  const insertMissingPlate = db.prepare(`
    INSERT INTO plates (
      id, cluster_id, catalog_code, title, slogan_id, slogan_en,
      year, month, dated, city, collective, medium, dimensions,
      repository, rights_uri, source_url, description, image_path, procedural_motif, accent_ink
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const bumpClusterCount = db.prepare(`
    UPDATE clusters
    SET sheet_count = sheet_count + 1,
        dated_count = dated_count + ?,
        undated_count = undated_count + ?,
        updated_at = datetime('now')
    WHERE id = ?
  `);

  db.exec('BEGIN');
  try {
    for (const id of SWAPPED_STARTER_PLATE_IDS) {
      const existing = existingById.get(id);
      const target = starterPlatesById.get(id);
      if (
        existing &&
        target &&
        typeof existing.image_path === 'string' &&
        existing.image_path.startsWith('/src/assets/images/indep1945_') &&
        existing.image_path !== target.imagePath
      ) {
        const nextCode =
          existing.catalog_code === target.catalogCode || !usedCatalogCodes.has(target.catalogCode)
            ? target.catalogCode
            : existing.catalog_code;
        if (nextCode !== existing.catalog_code) {
          usedCatalogCodes.delete(existing.catalog_code);
          usedCatalogCodes.add(nextCode);
        }
        updateSwappedPlate.run(
          nextCode,
          target.title,
          target.sloganId,
          target.sloganEn,
          target.year ?? null,
          target.month ?? null,
          target.dated ? 1 : 0,
          target.city,
          target.collective,
          target.medium,
          target.dimensions,
          target.repository,
          target.rightsUri ?? inferDefaultRightsUri(target.repository),
          target.sourceUrl ?? null,
          target.description,
          target.imagePath ?? null,
          target.proceduralMotif,
          target.accentInk,
          id
        );
      }
    }

    for (const p of missingPlates) {
      let code = p.catalogCode;
      if (usedCatalogCodes.has(code)) {
        code = `${p.catalogCode}-WM`;
      }
      if (usedCatalogCodes.has(code)) continue;
      usedCatalogCodes.add(code);

      insertMissingPlate.run(
        p.id,
        p.clusterId,
        code,
        p.title,
        p.sloganId,
        p.sloganEn,
        p.year ?? null,
        p.month ?? null,
        p.dated ? 1 : 0,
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
        p.accentInk
      );
      bumpClusterCount.run(p.dated ? 1 : 0, p.dated ? 0 : 1, p.clusterId);
    }

    if (needsCreditSync) {
      db.prepare(`
        UPDATE archive_settings
        SET source_credit_en = ?,
            source_credit_id = ?,
            about_lead_en = ?,
            about_lead_id = ?,
            about_body_en = ?,
            about_body_id = ?,
            updated_at = datetime('now')
        WHERE id = 1
      `).run(
        DEFAULT_ARCHIVE_PROFILE.sourceCreditEn,
        DEFAULT_ARCHIVE_PROFILE.sourceCreditId,
        DEFAULT_ARCHIVE_PROFILE.aboutLeadEn,
        DEFAULT_ARCHIVE_PROFILE.aboutLeadId,
        DEFAULT_ARCHIVE_PROFILE.aboutBodyEn,
        DEFAULT_ARCHIVE_PROFILE.aboutBodyId
      );
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const LEGACY_REPLACED_AVIF_PATHS = new Set([
  '/src/assets/images/indep1945_merdeka_tekening.avif',
  '/src/assets/images/indep1945_freedom_liberty_death.avif',
  '/src/assets/images/indep1945_djika_belanda_datang.avif',
]);

/**
 * Idempotently upgrades institutional source URLs, local .webp paths, and repository
 * attributions on pre-existing SPORA 45 databases without touching curator /uploads/
 * or custom-edited records.
 */
function syncInstitutionalSourcesOnStarterDb(db: DatabaseSync): void {
  const settings = db
    .prepare('SELECT site_title, about_body_en FROM archive_settings WHERE id = 1')
    .get() as { site_title: string; about_body_en: string } | undefined;
  if (!settings || settings.site_title !== 'SPORA 45') return;

  const clusterRows = db.prepare('SELECT id FROM clusters').all() as Array<{ id: string }>;
  const existingClusterIds = new Set(clusterRows.map((r) => r.id));

  const existingPlates = db
    .prepare(
      'SELECT id, catalog_code, title, dimensions, repository, rights_uri, source_url, description, image_path FROM plates'
    )
    .all() as Array<{
    id: string;
    catalog_code: string;
    title: string;
    dimensions: string;
    repository: string;
    rights_uri: string | null;
    source_url: string | null;
    description: string;
    image_path: string | null;
  }>;

  const existingById = new Map(existingPlates.map((p) => [p.id, p]));
  const usedCatalogCodes = new Set(existingPlates.map((p) => p.catalog_code));
  const starterById = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));
  const missingStarterPlates = ARCHIVE_PLATES.filter(
    (p) => !existingById.has(p.id) && existingClusterIds.has(p.clusterId)
  );
  const updates: Array<{
    id: string;
    title: string;
    dimensions: string;
    repository: string;
    rightsUri: string;
    sourceUrl: string | null;
    description: string;
    imagePath: string | null;
  }> = [];

  for (const row of existingPlates) {
    if (row.image_path && row.image_path.startsWith('/uploads/')) continue;
    const target = starterById.get(row.id);
    if (!target) continue;

    const targetUrl = target.sourceUrl ?? null;
    const targetImg = target.imagePath ?? null;
    const hasLegacySourceUrl =
      !row.source_url ||
      (row.source_url !== targetUrl &&
        (row.source_url.includes('commons.wikimedia.org/wiki/') ||
          row.source_url.includes('nationaalarchief.nl/onderzoeken/fotocollectie?searchTerm=') ||
          row.source_url === 'https://digitalcollections.universiteitleiden.nl/'));

    const needsImageUpgrade =
      Boolean(targetImg) &&
      (!row.image_path || LEGACY_REPLACED_AVIF_PATHS.has(row.image_path));

    const needsRepoFix =
      (row.repository !== target.repository &&
        (hasLegacySourceUrl ||
          needsImageUpgrade ||
          row.repository === 'Rijksmuseum Amsterdam · Wikimedia Commons (Public Domain)' ||
          row.repository.includes('(Catalog Reference)'))) ||
      (row.id === 'plate-propaganda-02' && row.repository.includes('Or. 27.011'));

    const needsDescFix =
      row.id === 'plate-wm-iwm-se5979' &&
      !row.description.includes('media-51479') &&
      row.description !== target.description;

    if (hasLegacySourceUrl || needsImageUpgrade || needsRepoFix || needsDescFix) {
      updates.push({
        id: row.id,
        title: hasLegacySourceUrl || needsRepoFix ? target.title : row.title,
        dimensions: hasLegacySourceUrl || needsRepoFix ? target.dimensions : row.dimensions,
        repository: needsRepoFix || hasLegacySourceUrl ? target.repository : row.repository,
        rightsUri:
          target.rightsUri ?? row.rights_uri ?? inferDefaultRightsUri(target.repository),
        sourceUrl: hasLegacySourceUrl ? targetUrl : row.source_url,
        description:
          needsImageUpgrade || needsRepoFix || needsDescFix ? target.description : row.description,
        imagePath: needsImageUpgrade ? targetImg : row.image_path,
      });
    }
  }

  const needsAboutSync = settings.about_body_en.includes('all 39 historical posters');

  if (updates.length === 0 && missingStarterPlates.length === 0 && !needsAboutSync) return;

  const stmt = db.prepare(`
    UPDATE plates
    SET title = ?,
        dimensions = ?,
        repository = ?,
        rights_uri = ?,
        source_url = ?,
        description = ?,
        image_path = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `);

  const insertMissingPlate = db.prepare(`
    INSERT INTO plates (
      id, cluster_id, catalog_code, title, slogan_id, slogan_en,
      year, month, dated, city, collective, medium, dimensions,
      repository, rights_uri, source_url, description, image_path, procedural_motif, accent_ink
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN');
  try {
    for (const u of updates) {
      stmt.run(
        u.title,
        u.dimensions,
        u.repository,
        u.rightsUri,
        u.sourceUrl,
        u.description,
        u.imagePath,
        u.id
      );
    }

    for (const p of missingStarterPlates) {
      if (usedCatalogCodes.has(p.catalogCode)) continue;
      usedCatalogCodes.add(p.catalogCode);
      insertMissingPlate.run(
        p.id,
        p.clusterId,
        p.catalogCode,
        p.title,
        p.sloganId,
        p.sloganEn,
        p.year ?? null,
        p.month ?? null,
        p.dated ? 1 : 0,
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
        p.accentInk
      );
    }

    if (needsAboutSync) {
      db.prepare(`
        UPDATE archive_settings
        SET about_body_en = ?,
            about_body_id = ?,
            updated_at = datetime('now')
        WHERE id = 1
      `).run(DEFAULT_ARCHIVE_PROFILE.aboutBodyEn, DEFAULT_ARCHIVE_PROFILE.aboutBodyId);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

const REDUNDANT_STARTER_DUPLICATES: ReadonlyArray<{ id: string; imagePath: string }> = [
  { id: 'plate-wm-na-5275', imagePath: '/src/assets/images/wm_na_5275_3jaar_2.webp' },
  { id: 'plate-wm-na-1673', imagePath: '/src/assets/images/wm_na_1673_ambarawa_bersatoelah_2.webp' },
  { id: 'plate-wm-na-6469', imagePath: '/src/assets/images/wm_na_6469_perdjoangan_1mei_2.webp' },
  { id: 'plate-wm-na-6470', imagePath: '/src/assets/images/wm_na_6470_perdjoangan_1mei_3.webp' },
  { id: 'plate-wm-na-3278', imagePath: '/src/assets/images/wm_na_3278_bloedbank_1.webp' },
];

const RENAMED_KEPT_SINGLETON_IDS = new Set([
  'plate-wm-na-5276',
  'plate-wm-na-1672',
  'plate-boeroeh-02',
  'plate-wm-na-3279',
]);

function pruneRedundantStarterPlatesOnStarterDb(db: DatabaseSync): void {
  const settings = db
    .prepare('SELECT site_title FROM archive_settings WHERE id = 1')
    .get() as { site_title: string } | undefined;
  if (!settings || settings.site_title !== 'SPORA 45') return;

  const deletePlateStmt = db.prepare('DELETE FROM plates WHERE id = ?');
  const decClusterStmt = db.prepare(`
    UPDATE clusters
    SET sheet_count = MAX(0, sheet_count - 1),
        dated_count = MAX(0, dated_count - ?),
        undated_count = MAX(0, undated_count - ?),
        updated_at = datetime('now')
    WHERE id = ?
  `);
  const updateSingletonStmt = db.prepare(`
    UPDATE plates
    SET title = ?, slogan_en = ?, description = ?, updated_at = datetime('now')
    WHERE id = ?
  `);

  const starterById = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

  db.exec('BEGIN');
  try {
    for (const dup of REDUNDANT_STARTER_DUPLICATES) {
      const row = db
        .prepare('SELECT id, cluster_id, dated, image_path FROM plates WHERE id = ?')
        .get(dup.id) as
        | { id: string; cluster_id: string; dated: number; image_path: string | null }
        | undefined;
      if (row && row.image_path === dup.imagePath) {
        deletePlateStmt.run(row.id);
        decClusterStmt.run(row.dated ? 1 : 0, row.dated ? 0 : 1, row.cluster_id);
      }
    }

    for (const id of RENAMED_KEPT_SINGLETON_IDS) {
      const target = starterById.get(id);
      if (!target) continue;
      const existing = db
        .prepare('SELECT title, image_path FROM plates WHERE id = ?')
        .get(id) as { title: string; image_path: string | null } | undefined;
      if (
        existing &&
        existing.image_path === target.imagePath &&
        existing.title !== target.title &&
        /\((?:Panel (?:I|III)|Variant I|II)\)$/.test(existing.title)
      ) {
        updateSingletonStmt.run(target.title, target.sloganEn, target.description, id);
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function reconcileStarterClusterCountsFromPlates(db: DatabaseSync): void {
  const settings = db
    .prepare('SELECT site_title FROM archive_settings WHERE id = 1')
    .get() as { site_title: string } | undefined;
  if (!settings || settings.site_title !== 'SPORA 45') return;

  const clusters = db
    .prepare('SELECT id, sheet_count, dated_count, undated_count FROM clusters')
    .all() as Array<{
    id: string;
    sheet_count: number;
    dated_count: number;
    undated_count: number;
  }>;

  const countsByCluster = new Map<
    string,
    { total: number; dated: number; undated: number }
  >();
  const plateCounts = db
    .prepare(
      `SELECT cluster_id,
              COUNT(*) AS total,
              COALESCE(SUM(CASE WHEN dated = 1 THEN 1 ELSE 0 END), 0) AS dated,
              COALESCE(SUM(CASE WHEN dated = 0 THEN 1 ELSE 0 END), 0) AS undated
       FROM plates
       GROUP BY cluster_id`
    )
    .all() as Array<{
    cluster_id: string;
    total: number;
    dated: number;
    undated: number;
  }>;

  for (const row of plateCounts) {
    countsByCluster.set(row.cluster_id, {
      total: row.total,
      dated: row.dated,
      undated: row.undated,
    });
  }

  const updates = clusters
    .map((c) => {
      const real = countsByCluster.get(c.id) ?? { total: 0, dated: 0, undated: 0 };
      if (
        c.sheet_count === real.total &&
        c.dated_count === real.dated &&
        c.undated_count === real.undated
      ) {
        return null;
      }
      return { id: c.id, ...real };
    })
    .filter((u): u is { id: string; total: number; dated: number; undated: number } => u !== null);

  if (updates.length === 0) return;

  const stmt = db.prepare(`
    UPDATE clusters
    SET sheet_count = ?,
        dated_count = ?,
        undated_count = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `);

  db.exec('BEGIN');
  try {
    for (const u of updates) {
      stmt.run(u.total, u.dated, u.undated, u.id);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function seedSettingsIfEmpty(db: DatabaseSync): void {
  const row = db
    .prepare('SELECT COUNT(*) AS count FROM archive_settings')
    .get() as { count: number };
  if (row && row.count > 0) return;

  const p = DEFAULT_ARCHIVE_PROFILE;
  db.prepare(`
    INSERT INTO archive_settings (
      id, site_title, subtitle_en, subtitle_id, curator_name,
      source_credit_en, source_credit_id,
      about_lead_en, about_lead_id, about_body_en, about_body_id,
      span_start, span_end, default_year, milestones_json
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    p.siteTitle,
    p.subtitleEn,
    p.subtitleId,
    p.curatorName,
    p.sourceCreditEn,
    p.sourceCreditId,
    p.aboutLeadEn,
    p.aboutLeadId,
    p.aboutBodyEn,
    p.aboutBodyId,
    p.spanStart,
    p.spanEnd,
    p.defaultYear,
    JSON.stringify(p.milestones)
  );
}

function seedIfEmpty(db: DatabaseSync): void {
  const row = db.prepare('SELECT COUNT(*) AS count FROM clusters').get() as { count: number };
  if (row && row.count > 0) return;

  insertClustersAndPlates(db, STRAIN_CLUSTERS, ARCHIVE_PLATES);
}

function insertClustersAndPlates(
  db: DatabaseSync,
  clusters: StrainCluster[],
  plates: ArchivePlate[]
): void {
  const insertCluster = db.prepare(`
    INSERT INTO clusters (
      id, idx, archive_label, archive_title, machine_label,
      sheet_count, dated_count, undated_count, peak_year, origin_city,
      summary, taxonomy_divergence, radius,
      positions_json, persistence_json, connections_json, atlas_range_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPlate = db.prepare(`
    INSERT INTO plates (
      id, cluster_id, catalog_code, title, slogan_id, slogan_en,
      year, month, dated, city, collective, medium, dimensions,
      repository, rights_uri, source_url, description, image_path, procedural_motif, accent_ink
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN');
  try {
    for (const c of clusters) {
      insertCluster.run(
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
        JSON.stringify(c.positions),
        JSON.stringify(c.persistenceCurve),
        JSON.stringify(c.connections),
        JSON.stringify(c.atlasTileRange)
      );
    }

    for (const p of plates) {
      insertPlate.run(
        p.id,
        p.clusterId,
        p.catalogCode,
        p.title,
        p.sloganId,
        p.sloganEn,
        p.year ?? null,
        p.month ?? null,
        p.dated ? 1 : 0,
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
        p.accentInk
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

function mapClusterRow(row: ClusterRow): StrainCluster {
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

function mapPlateRow(row: PlateRow): ArchivePlate {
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

function mapSettingsRow(row: ArchiveSettingsRow): ArchiveProfile {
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

export function getArchiveProfile(): ArchiveProfile {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM archive_settings WHERE id = 1')
    .get() as unknown as ArchiveSettingsRow | undefined;
  return row ? mapSettingsRow(row) : DEFAULT_ARCHIVE_PROFILE;
}

export function updateArchiveProfile(input: ArchiveProfile): ArchiveProfile {
  const db = getDb();
  const prev = getArchiveProfile();

  db.exec('BEGIN');
  try {
    db.prepare(`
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
    `).run(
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
      JSON.stringify(input.milestones)
    );

    if (prev.spanStart !== input.spanStart || prev.spanEnd !== input.spanEnd) {
      const span = Math.max(1, input.spanEnd - input.spanStart);
      const rows = db
        .prepare('SELECT id, peak_year, positions_json FROM clusters')
        .all() as Array<{ id: string; peak_year: number; positions_json: string }>;
      const updatePos = db.prepare('UPDATE clusters SET positions_json = ? WHERE id = ?');
      for (const row of rows) {
        const positions = JSON.parse(row.positions_json) as StrainCluster['positions'];
        const norm = Math.max(0, Math.min(1, (row.peak_year - input.spanStart) / span));
        positions.timeline[0] = Number((-5 + norm * 10).toFixed(2));
        updatePos.run(JSON.stringify(positions), row.id);
      }
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getArchiveProfile();
}

export function listClusters(): StrainCluster[] {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM clusters ORDER BY idx ASC').all() as unknown as ClusterRow[];
  return rows.map(mapClusterRow);
}

export function getClusterById(id: string): StrainCluster | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM clusters WHERE id = ?').get(id) as unknown as ClusterRow | undefined;
  return row ? mapClusterRow(row) : null;
}

export interface CreateClusterInput {
  id: string;
  archiveLabel: string;
  archiveTitle: string;
  machineLabel: string;
  originCity: string;
  peakYear: number;
  sheetCount?: number;
  radius?: number;
  summary: string;
  taxonomyDivergence: string;
  connections?: string[];
  persistenceCurve?: Record<number, number>;
}

export interface UpdateClusterInput {
  archiveLabel: string;
  archiveTitle: string;
  machineLabel: string;
  originCity: string;
  peakYear: number;
  summary: string;
  taxonomyDivergence: string;
  sheetCount?: number;
  radius?: number;
  connections?: string[];
}

function generateLayoutPositions(index: number, peakYear: number, spanStart: number, spanEnd: number) {
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const theta = index * goldenAngle;
  const ringR = 2.8 + (index % 3) * 1.1;
  const archive: [number, number, number] = [
    Number((Math.cos(theta) * ringR).toFixed(2)),
    Number((((index % 5) - 2) * 1.35).toFixed(2)),
    Number((Math.sin(theta) * (ringR * 0.75)).toFixed(2)),
  ];

  const mTheta = theta + 1.45;
  const machine: [number, number, number] = [
    Number((Math.cos(mTheta) * ringR).toFixed(2)),
    Number((((index % 4) - 1.5) * 1.6).toFixed(2)),
    Number((Math.sin(mTheta) * (ringR * 0.85)).toFixed(2)),
  ];

  const span = Math.max(1, spanEnd - spanStart);
  const norm = Math.max(0, Math.min(1, (peakYear - spanStart) / span));
  const timelineX = Number((-5 + norm * 10).toFixed(2));
  const timeline: [number, number, number] = [
    timelineX,
    Number((((index % 5) - 2) * 1.1).toFixed(2)),
    Number((Math.sin(index * 1.3) * 1.8).toFixed(2)),
  ];

  return { archive, machine, timeline };
}

function buildDefaultPersistenceCurve(
  peakYear: number,
  spanStart: number,
  spanEnd: number
): Record<number, number> {
  const curve: Record<number, number> = {};
  const steps = 8;
  const span = Math.max(1, spanEnd - spanStart);
  for (let i = 0; i <= steps; i++) {
    const yr = Math.round(spanStart + (span * i) / steps);
    const dist = Math.abs(yr - peakYear) / Math.max(1, span * 0.5);
    curve[yr] = Number(Math.max(0.28, Math.min(1.0, 1.0 - dist * 0.55)).toFixed(2));
  }
  curve[peakYear] = 1.0;
  return curve;
}

export function createClusterRecord(input: CreateClusterInput): StrainCluster {
  const db = getDb();
  const profile = getArchiveProfile();
  const maxRow = db
    .prepare('SELECT COALESCE(MAX(idx), 0) AS maxIdx FROM clusters')
    .get() as { maxIdx: number };
  const nextIdx = (maxRow?.maxIdx ?? 0) + 1;

  const positions = generateLayoutPositions(
    nextIdx,
    input.peakYear,
    profile.spanStart,
    profile.spanEnd
  );
  const persistence =
    input.persistenceCurve ??
    buildDefaultPersistenceCurve(input.peakYear, profile.spanStart, profile.spanEnd);

  const sheetCount = Math.max(0, input.sheetCount ?? 0);
  const radius = Math.max(1.0, Math.min(2.4, input.radius ?? 1.5));
  const tileStart = ((nextIdx - 1) * 6) % 92;
  const tileEnd = Math.min(99, tileStart + 7);

  db.prepare(`
    INSERT INTO clusters (
      id, idx, archive_label, archive_title, machine_label,
      sheet_count, dated_count, undated_count, peak_year, origin_city,
      summary, taxonomy_divergence, radius,
      positions_json, persistence_json, connections_json, atlas_range_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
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
    JSON.stringify([tileStart, tileEnd])
  );

  return getClusterById(input.id)!;
}

export function updateClusterRecord(id: string, input: UpdateClusterInput): StrainCluster | null {
  const db = getDb();
  const existing = getClusterById(id);
  if (!existing) return null;

  const profile = getArchiveProfile();
  const nextSheetCount =
    typeof input.sheetCount === 'number' && Number.isFinite(input.sheetCount)
      ? Math.max(0, Math.round(input.sheetCount))
      : existing.sheetCount;
  const nextRadius =
    typeof input.radius === 'number' && Number.isFinite(input.radius)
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

  db.prepare(`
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
  `).run(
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
    id
  );

  return getClusterById(id);
}

export function deleteClusterRecord(id: string): boolean {
  const db = getDb();
  const existing = getClusterById(id);
  if (!existing) return false;

  db.exec('BEGIN');
  try {
    // Clean dangling filament references in other clusters
    const others = listClusters().filter((c) => c.id !== id && c.connections.includes(id));
    const updateConn = db.prepare('UPDATE clusters SET connections_json = ? WHERE id = ?');
    for (const c of others) {
      updateConn.run(JSON.stringify(c.connections.filter((cid) => cid !== id)), c.id);
    }
    db.prepare('DELETE FROM clusters WHERE id = ?').run(id);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return true;
}

export function listPlates(clusterId?: string): ArchivePlate[] {
  const db = getDb();
  const rows = clusterId
    ? (db
        .prepare(
          'SELECT * FROM plates WHERE cluster_id = ? ORDER BY COALESCE(year, 9999) ASC, COALESCE(month, 13) ASC, catalog_code ASC'
        )
        .all(clusterId) as unknown as PlateRow[])
    : (db
        .prepare(
          'SELECT * FROM plates ORDER BY COALESCE(year, 9999) ASC, COALESCE(month, 13) ASC, catalog_code ASC'
        )
        .all() as unknown as PlateRow[]);
  return rows.map(mapPlateRow);
}

export function getPlateById(id: string): ArchivePlate | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM plates WHERE id = ?').get(id) as unknown as PlateRow | undefined;
  return row ? mapPlateRow(row) : null;
}

export interface PlateInput {
  clusterId: string;
  catalogCode: string;
  title: string;
  sloganId: string;
  sloganEn: string;
  year: number | null;
  month?: number | null;
  dated: boolean;
  city: string;
  collective: string;
  medium: string;
  dimensions: string;
  repository: string;
  rightsUri?: string;
  sourceUrl?: string;
  description: string;
  imagePath?: string;
  proceduralMotif: ProceduralMotif;
  accentInk: ArchivePlate['accentInk'];
}

export function createPlateRecord(id: string, input: PlateInput): ArchivePlate {
  const db = getDb();
  db.exec('BEGIN');
  try {
    db.prepare(`
      INSERT INTO plates (
        id, cluster_id, catalog_code, title, slogan_id, slogan_en,
        year, month, dated, city, collective, medium, dimensions,
        repository, rights_uri, source_url, description, image_path, procedural_motif, accent_ink
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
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
      input.accentInk
    );

    db.prepare(`
      UPDATE clusters
      SET sheet_count = sheet_count + 1,
          dated_count = dated_count + ?,
          undated_count = undated_count + ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(input.dated ? 1 : 0, input.dated ? 0 : 1, input.clusterId);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getPlateById(id)!;
}

export function updatePlateRecord(id: string, input: PlateInput): ArchivePlate | null {
  const db = getDb();
  const existing = getPlateById(id);
  if (!existing) return null;

  db.exec('BEGIN');
  try {
    db.prepare(`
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
    `).run(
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
      id
    );

    if (existing.clusterId !== input.clusterId || existing.dated !== input.dated) {
      db.prepare(`
        UPDATE clusters
        SET sheet_count = MAX(0, sheet_count - 1),
            dated_count = MAX(0, dated_count - ?),
            undated_count = MAX(0, undated_count - ?)
        WHERE id = ?
      `).run(existing.dated ? 1 : 0, existing.dated ? 0 : 1, existing.clusterId);

      db.prepare(`
        UPDATE clusters
        SET sheet_count = sheet_count + 1,
            dated_count = dated_count + ?,
            undated_count = undated_count + ?
        WHERE id = ?
      `).run(input.dated ? 1 : 0, input.dated ? 0 : 1, input.clusterId);
    }

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return getPlateById(id);
}

export function deletePlateRecord(id: string): boolean {
  const db = getDb();
  const existing = getPlateById(id);
  if (!existing) return false;

  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM plates WHERE id = ?').run(id);
    db.prepare(`
      UPDATE clusters
      SET sheet_count = MAX(0, sheet_count - 1),
          dated_count = MAX(0, dated_count - ?),
          undated_count = MAX(0, undated_count - ?),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(existing.dated ? 1 : 0, existing.dated ? 0 : 1, existing.clusterId);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return true;
}

export function replaceArchiveCollection(
  profile: ArchiveProfile,
  clusters: StrainCluster[],
  plates: ArchivePlate[]
): void {
  const db = getDb();
  db.exec('BEGIN');
  try {
    db.prepare('DELETE FROM plates').run();
    db.prepare('DELETE FROM clusters').run();

    const insertCluster = db.prepare(`
      INSERT INTO clusters (
        id, idx, archive_label, archive_title, machine_label,
        sheet_count, dated_count, undated_count, peak_year, origin_city,
        summary, taxonomy_divergence, radius,
        positions_json, persistence_json, connections_json, atlas_range_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertPlate = db.prepare(`
      INSERT INTO plates (
        id, cluster_id, catalog_code, title, slogan_id, slogan_en,
        year, month, dated, city, collective, medium, dimensions,
        repository, rights_uri, source_url, description, image_path, procedural_motif, accent_ink
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const c of clusters) {
      insertCluster.run(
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
        JSON.stringify(c.positions),
        JSON.stringify(c.persistenceCurve),
        JSON.stringify(c.connections),
        JSON.stringify(c.atlasTileRange)
      );
    }

    for (const p of plates) {
      insertPlate.run(
        p.id,
        p.clusterId,
        p.catalogCode,
        p.title,
        p.sloganId,
        p.sloganEn,
        p.year ?? null,
        p.month ?? null,
        p.dated ? 1 : 0,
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
        p.accentInk
      );
    }

    db.prepare(`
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
    `).run(
      profile.siteTitle,
      profile.subtitleEn,
      profile.subtitleId,
      profile.curatorName,
      profile.sourceCreditEn,
      profile.sourceCreditId,
      profile.aboutLeadEn,
      profile.aboutLeadId,
      profile.aboutBodyEn,
      profile.aboutBodyId,
      profile.spanStart,
      profile.spanEnd,
      profile.defaultYear,
      JSON.stringify(profile.milestones)
    );

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getArchiveSummaryFromDb() {
  const db = getDb();
  const clusterRow = db
    .prepare('SELECT COUNT(*) AS clusterCount FROM clusters')
    .get() as { clusterCount: number };
  const plateRow = db
    .prepare(
      `SELECT COUNT(*) AS totalSheets,
              COALESCE(SUM(CASE WHEN dated = 1 THEN 1 ELSE 0 END), 0) AS datedSheets,
              COALESCE(SUM(CASE WHEN dated = 0 THEN 1 ELSE 0 END), 0) AS undatedSheets
       FROM plates`
    )
    .get() as {
    totalSheets: number;
    datedSheets: number;
    undatedSheets: number;
  };
  const profile = getArchiveProfile();

  return {
    clusterCount: clusterRow.clusterCount,
    totalSheets: plateRow.totalSheets,
    datedSheets: plateRow.datedSheets,
    undatedSheets: plateRow.undatedSheets,
    spanStart: profile.spanStart,
    spanEnd: profile.spanEnd,
    sourceCredit: profile.sourceCreditEn,
  };
}
