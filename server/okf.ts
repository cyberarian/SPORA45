import fs from 'node:fs';
import path from 'node:path';
import JSZip from 'jszip';
import YAML from 'yaml';
import {
  formatPlateEdtfDate,
  formatPlatePublishDate,
  getRightsPresetInfo,
  getSafeExternalUrl,
  inferDefaultRightsUri,
} from '../src/data/reformasiArchive.ts';
import type {
  ArchivePlate,
  ArchiveProfile,
  ProceduralMotif,
  StrainCluster,
  TimelineMilestone,
} from '../src/data/reformasiArchive.ts';

export const OKF_BUNDLE_VERSION = '0.3';
const MAX_ZIP_COMPRESSED_BYTES = 25 * 1024 * 1024; // 25 MB compressed
const MAX_ZIP_UNCOMPRESSED_TEXT_BYTES = 12 * 1024 * 1024; // 12 MB markdown
const MAX_ZIP_UNCOMPRESSED_ASSET_BYTES = 50 * 1024 * 1024; // 50 MB total binary assets
const MAX_SINGLE_ASSET_BYTES = 5 * 1024 * 1024; // 5 MB per artwork asset
const MAX_ZIP_ENTRIES = 1500;

const ALLOWED_MOTIFS: ReadonlySet<string> = new Set([
  'barricade',
  'wayang',
  'fist',
  'dome',
  'candle',
  'banner',
  'stencil',
  'rice',
  'megaphone',
  'type',
  'puppet',
  'umbrella',
]);

const ALLOWED_INKS: ReadonlySet<string> = new Set([
  'crimson',
  'vermilion',
  'ochre',
  'charcoal',
]);

const ALLOWED_OKF_STATUS: ReadonlySet<string> = new Set([
  'draft',
  'stable',
  'deprecated',
]);

const STANDARD_ROOT_KEYS: ReadonlySet<string> = new Set([
  'okf_version',
  'title',
  'description',
  'license',
]);

const STANDARD_CONCEPT_KEYS: ReadonlySet<string> = new Set([
  'type',
  'title',
  'description',
  'status',
  'superseded_by',
  'stale_after',
  'sources',
  'generated',
  'verified',
  'tags',
]);

export interface OkfExtractedAsset {
  path: string;
  filename: string;
  ext: string;
  buffer: Buffer;
}

export interface OkfBundleData {
  textFiles: Record<string, string>;
  binaryAssets: Map<string, Buffer>;
}

function safeSlug(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

function cleanStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isAllowedExtensionKey(key: string): boolean {
  return /^x-[a-z0-9]+-[a-z0-9-]+$/i.test(key);
}

export function matchesAssetImageSignature(buffer: Buffer, ext: string): boolean {
  const cleanExt = ext.toLowerCase();
  if (cleanExt === 'png') {
    return (
      buffer.length >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (cleanExt === 'jpg' || cleanExt === 'jpeg') {
    return (
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff
    );
  }
  if (cleanExt === 'gif') {
    const hdr = buffer.subarray(0, 6).toString('ascii');
    return hdr === 'GIF87a' || hdr === 'GIF89a';
  }
  if (cleanExt === 'webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (cleanExt === 'avif') {
    if (buffer.length < 16) return false;
    const box = buffer.subarray(4, 8).toString('ascii');
    const brands = buffer.subarray(8, Math.min(buffer.length, 32)).toString('ascii');
    return (
      box === 'ftyp' &&
      (brands.includes('avif') || brands.includes('avis') || brands.includes('mif1'))
    );
  }
  return false;
}

function formatFrontmatterAndBody(frontmatter: Record<string, unknown>, body: string): string {
  const yamlText = YAML.stringify(frontmatter, {
    lineWidth: 100,
    minContentWidth: 20,
  }).trimEnd();
  return `---\n${yamlText}\n---\n\n${body.trim()}\n`;
}

function plateFileSlug(plate: ArchivePlate, usedSlugs: Set<string>): string {
  const base = safeSlug(plate.catalogCode || plate.id, 'artwork');
  let candidate = base;
  let n = 2;
  while (usedSlugs.has(candidate) || candidate === 'index' || candidate === 'log') {
    candidate = `${base}-${n++}`;
  }
  usedSlugs.add(candidate);
  return candidate;
}

function clusterFileSlug(cluster: StrainCluster, usedSlugs: Set<string>): string {
  const base = safeSlug(cluster.id || cluster.archiveLabel, 'series');
  let candidate = base;
  let n = 2;
  while (usedSlugs.has(candidate) || candidate === 'index' || candidate === 'log') {
    candidate = `${base}-${n++}`;
  }
  usedSlugs.add(candidate);
  return candidate;
}

function resolvePlateRights(plate: Pick<ArchivePlate, 'repository' | 'rightsUri'>): {
  code: string;
  uri: string;
} {
  const info = getRightsPresetInfo(plate.rightsUri, plate.repository);
  return { code: info.code, uri: info.uri };
}

function resolveLocalAssetBuffer(
  imagePath: string | undefined,
  assetsImagesDir: string,
  uploadsDir: string
): { filename: string; buffer: Buffer } | null {
  if (!imagePath) return null;

  if (imagePath.startsWith('/src/assets/images/')) {
    const fname = path.basename(imagePath);
    const resolvedDir = path.resolve(assetsImagesDir);
    const full = path.resolve(resolvedDir, fname);
    if (!full.startsWith(resolvedDir + path.sep) || !fs.existsSync(full)) return null;
    return { filename: fname, buffer: fs.readFileSync(full) };
  }

  if (imagePath.startsWith('/uploads/')) {
    const fname = path.basename(imagePath);
    const resolvedDir = path.resolve(uploadsDir);
    const full = path.resolve(resolvedDir, fname);
    if (!full.startsWith(resolvedDir + path.sep) || !fs.existsSync(full)) return null;
    return { filename: fname, buffer: fs.readFileSync(full) };
  }

  return null;
}

/**
 * Serializes the full active archive + local visual assets into a compliant
 * Open Knowledge Format (OKF v0.3) directory structure.
 */
export function buildOkfBundleData(
  profile: ArchiveProfile,
  clusters: StrainCluster[],
  plates: ArchivePlate[],
  dirs?: { assetsImagesDir?: string; uploadsDir?: string }
): OkfBundleData {
  const assetsImagesDir =
    dirs?.assetsImagesDir ?? path.resolve(process.cwd(), 'src/assets/images');
  const uploadsDir = dirs?.uploadsDir ?? path.resolve(process.cwd(), 'data/uploads');

  const textFiles: Record<string, string> = {};
  const binaryAssets = new Map<string, Buffer>();
  const nowDate = new Date();
  const todayIso = nowDate.toISOString().slice(0, 10);
  const timestampIso = nowDate.toISOString().replace(/\.\d{3}Z$/, 'Z');
  const curatorAgentId = `human:${safeSlug(profile.curatorName, 'curator')}`;

  const usedSeriesSlugs = new Set<string>();
  const clusterToFile = new Map<string, string>();
  for (const c of clusters) {
    clusterToFile.set(c.id, clusterFileSlug(c, usedSeriesSlugs));
  }

  const usedArtworkSlugs = new Set<string>();
  const plateToFile = new Map<string, string>();
  for (const p of plates) {
    plateToFile.set(p.id, plateFileSlug(p, usedArtworkSlugs));
  }

  const clusterById = new Map(clusters.map((c) => [c.id, c]));

  // Collect binary image assets referenced by plates
  const plateAssetFilename = new Map<string, string>();
  const assetIndexRows: Array<{
    filename: string;
    sizeBytes: number;
    catalogCode: string;
    artworkSlug: string;
    license: string;
    rightsUri: string;
    repository: string;
  }> = [];

  for (const p of plates) {
    const resolved = resolveLocalAssetBuffer(p.imagePath, assetsImagesDir, uploadsDir);
    if (!resolved) continue;
    let uniqueName = resolved.filename;
    let n = 2;
    while (
      binaryAssets.has(`assets/${uniqueName}`) &&
      !binaryAssets.get(`assets/${uniqueName}`)?.equals(resolved.buffer)
    ) {
      const ext = path.extname(resolved.filename);
      const base = path.basename(resolved.filename, ext);
      uniqueName = `${base}-${n++}${ext}`;
    }
    binaryAssets.set(`assets/${uniqueName}`, resolved.buffer);
    plateAssetFilename.set(p.id, uniqueName);
    const rights = resolvePlateRights(p);
    assetIndexRows.push({
      filename: uniqueName,
      sizeBytes: resolved.buffer.length,
      catalogCode: p.catalogCode,
      artworkSlug: plateToFile.get(p.id)!,
      license: rights.code,
      rightsUri: rights.uri,
      repository: p.repository,
    });
  }

  // 1. Root index.md — strictly standard OKF v0.3 keys + x-spora-* extensions
  const rootFrontmatter: Record<string, unknown> = {
    okf_version: OKF_BUNDLE_VERSION,
    title: profile.siteTitle,
    description: profile.aboutLeadEn,
    license: 'CC0-1.0 AND CC-BY-4.0',
    'x-spora-curator': profile.curatorName,
    'x-spora-updated': timestampIso,
    'x-spora-profile': {
      siteTitle: profile.siteTitle,
      subtitleEn: profile.subtitleEn,
      subtitleId: profile.subtitleId,
      curatorName: profile.curatorName,
      sourceCreditEn: profile.sourceCreditEn,
      sourceCreditId: profile.sourceCreditId,
      aboutLeadEn: profile.aboutLeadEn,
      aboutLeadId: profile.aboutLeadId,
      aboutBodyEn: profile.aboutBodyEn,
      aboutBodyId: profile.aboutBodyId,
      spanStart: profile.spanStart,
      spanEnd: profile.spanEnd,
      defaultYear: profile.defaultYear,
      milestones: profile.milestones,
    },
  };

  const milestoneLines = profile.milestones
    .map((m) => `- **${m.year} — ${m.label}**: ${m.context}`)
    .join('\n');

  const rootBody = `# ${profile.siteTitle}

> ${profile.subtitleEn}

${profile.aboutLeadEn}

${profile.aboutBodyEn}

## Bundle Navigation

- [Series Index](./series/index.md) — ${clusters.length} thematic visual series
- [Artworks Index](./artworks/index.md) — ${plates.length} cataloged works
- [Assets Manifest](./assets/index.md) — ${binaryAssets.size} bundled image scans
- [Curation Log](./log.md) — Revision & export history

## Timeline Span (${profile.spanStart}–${profile.spanEnd})

Default focus year: **${profile.defaultYear}**

${milestoneLines || '- No milestones defined.'}

## Provenance & Curator

- **Curator:** ${profile.curatorName}
- **Attribution:** ${profile.sourceCreditEn}
`;

  textFiles['index.md'] = formatFrontmatterAndBody(rootFrontmatter, rootBody);

  // 2. Root log.md (newest-first ISO date headings, no YAML frontmatter)
  textFiles['log.md'] = `# Curation Log — ${profile.siteTitle}

## ${todayIso}

- Exported **${profile.siteTitle}** as a compliant OKF v${OKF_BUNDLE_VERSION} knowledge bundle (${clusters.length} series, ${plates.length} cataloged works, ${binaryAssets.size} image assets).
- Curator verification recorded by \`${curatorAgentId}\` at \`${timestampIso}\`.
- Configured timeline span: ${profile.spanStart}–${profile.spanEnd} (initial focus year ${profile.defaultYear}).
`;

  // 3. series/index.md (directory index MUST omit YAML frontmatter per OKF v0.3 rules)
  const seriesIndexLines = clusters.map((c) => {
    const slug = clusterToFile.get(c.id)!;
    return `- [${c.archiveLabel} — ${c.archiveTitle}](./${slug}.md) · Peak ${c.peakYear} · ${c.sheetCount} works`;
  });
  textFiles['series/index.md'] = `# Series Index

${seriesIndexLines.join('\n')}
`;

  // 4. series/<id>.md concept files (100% compliant OKF v0.3 concept frontmatter)
  for (const c of clusters) {
    const slug = clusterToFile.get(c.id)!;
    const clusterPlates = plates.filter((p) => p.clusterId === c.id);
    const seriesFm: Record<string, unknown> = {
      type: 'Series',
      title: c.archiveTitle,
      description: c.summary,
      status: 'stable',
      tags: [c.id, safeSlug(c.archiveLabel, 'series'), safeSlug(c.machineLabel, 'visual')],
      sources: [
        {
          id: safeSlug(`series-${c.id}-${c.originCity}`, `source-${c.id}`),
          author: profile.curatorName,
          last_modified: timestampIso,
          'x-spora-repository': profile.sourceCreditEn,
          'x-spora-origin': c.originCity,
        },
      ],
      generated: {
        by: curatorAgentId,
        at: timestampIso,
      },
      verified: {
        by: curatorAgentId,
        at: timestampIso,
      },
      'x-spora-cluster': {
        id: c.id,
        index: c.index,
        archiveLabel: c.archiveLabel,
        machineLabel: c.machineLabel,
        originCity: c.originCity,
        peakYear: c.peakYear,
        sheetCount: c.sheetCount,
        datedCount: c.datedCount,
        undatedCount: c.undatedCount,
        radius: c.radius,
        positions: c.positions,
        persistenceCurve: c.persistenceCurve,
        connections: c.connections,
        atlasTileRange: c.atlasTileRange,
      },
    };

    const connLinks = c.connections
      .map((cid) => {
        const target = clusterById.get(cid);
        const targetSlug = clusterToFile.get(cid);
        if (!target || !targetSlug) return null;
        return `- [${target.archiveLabel} — ${target.archiveTitle}](./${targetSlug}.md)`;
      })
      .filter(Boolean)
      .join('\n');

    const artworkLinks = clusterPlates
      .map((p) => {
        const pSlug = plateToFile.get(p.id)!;
        const dateLabel = formatPlatePublishDate(p, 'en');
        return `- [${p.catalogCode} — ${p.title} (${dateLabel})](../artworks/${pSlug}.md)`;
      })
      .join('\n');

    const seriesBody = `# ${c.archiveTitle}

**Archive HUD Label:** \`${c.archiveLabel}\`  
**Machine Vision Label:** \`${c.machineLabel}\`  
**Origin:** ${c.originCity} · **Peak Year:** ${c.peakYear} · **Works:** ${c.sheetCount} (${c.datedCount} dated, ${c.undatedCount} undated)

## Curatorial Summary

${c.summary}

## Taxonomy Divergence

${c.taxonomyDivergence}

## Connected Series

${connLinks || '- None linked'}

## Cataloged Works (${clusterPlates.length})

${artworkLinks || '- No cataloged works assigned yet.'}
`;

    textFiles[`series/${slug}.md`] = formatFrontmatterAndBody(seriesFm, seriesBody);
  }

  // 5. artworks/index.md (directory index MUST omit YAML frontmatter per OKF v0.3 rules)
  const artworkIndexLines = plates.map((p) => {
    const slug = plateToFile.get(p.id)!;
    const seriesName = clusterById.get(p.clusterId)?.archiveLabel ?? p.clusterId;
    const dateLabel = formatPlatePublishDate(p, 'en');
    return `- [${p.catalogCode} — ${p.title}](./${slug}.md) · ${dateLabel} · ${seriesName}`;
  });
  textFiles['artworks/index.md'] = `# Artworks Index

${artworkIndexLines.join('\n')}
`;

  // 6. artworks/<catalogCode>.md concept files
  for (const p of plates) {
    const slug = plateToFile.get(p.id)!;
    const parentCluster = clusterById.get(p.clusterId);
    const parentClusterSlug = clusterToFile.get(p.clusterId);
    const embeddedFile = plateAssetFilename.get(p.id);
    const rights = resolvePlateRights(p);
    const edtfDate = formatPlateEdtfDate(p);
    const dateLabel = formatPlatePublishDate(p, 'en', false);
    const validMonth =
      typeof p.month === 'number' && Number.isInteger(p.month) && p.month >= 1 && p.month <= 12
        ? p.month
        : null;
    const validYear =
      typeof p.year === 'number' && Number.isInteger(p.year) ? p.year : null;
    const lastModifiedIso = validYear
      ? `${validYear}-${String(validMonth ?? 1).padStart(2, '0')}-01T00:00:00Z`
      : timestampIso;

    const safeSourceUrl = getSafeExternalUrl(p.sourceUrl);

    const artworkFm: Record<string, unknown> = {
      type: 'Artwork',
      title: p.title,
      description: p.description,
      status: 'stable',
      tags: [
        p.clusterId,
        validYear ? String(validYear) : 'undated',
        ...(validMonth ? [`month-${String(validMonth).padStart(2, '0')}`] : []),
        p.proceduralMotif,
        safeSlug(rights.code, 'archive'),
      ],
      sources: [
        {
          id: safeSlug(p.catalogCode, p.id),
          author: p.collective,
          last_modified: lastModifiedIso,
          ...(safeSourceUrl ? { url: safeSourceUrl } : {}),
          'x-spora-repository': p.repository,
          'x-spora-license': rights.code,
          'x-spora-rights-uri': rights.uri,
          'x-spora-edtf': edtfDate,
          'x-spora-year': validYear,
          'x-spora-month': validMonth,
          'x-spora-dated': p.dated,
        },
      ],
      generated: {
        by: curatorAgentId,
        at: timestampIso,
      },
      verified: {
        by: curatorAgentId,
        at: timestampIso,
      },
      'x-spora-artwork': {
        id: p.id,
        catalogCode: p.catalogCode,
        clusterId: p.clusterId,
        sloganId: p.sloganId,
        sloganEn: p.sloganEn,
        year: validYear,
        month: validMonth,
        dated: p.dated,
        edtfDate,
        city: p.city,
        collective: p.collective,
        medium: p.medium,
        dimensions: p.dimensions,
        repository: p.repository,
        rightsUri: rights.uri,
        ...(safeSourceUrl ? { sourceUrl: safeSourceUrl } : {}),
        ...(p.imagePath ? { imagePath: p.imagePath } : {}),
        ...(embeddedFile ? { assetRef: `../assets/${embeddedFile}` } : {}),
        proceduralMotif: p.proceduralMotif,
        accentInk: p.accentInk,
      },
    };

    const seriesRef =
      parentCluster && parentClusterSlug
        ? `[${parentCluster.archiveLabel}](../series/${parentClusterSlug}.md)`
        : p.clusterId;

    const imageBlock = embeddedFile
      ? `\n![${p.title}](../assets/${embeddedFile})\n`
      : '';

    const artworkBody = `# ${p.title}
${imageBlock}
- **Catalog Code:** \`${p.catalogCode}\`
- **Series:** ${seriesRef}
- **Published:** ${dateLabel} (${p.dated ? 'Dated' : 'Undated / Approximate'}) · **EDTF:** \`${edtfDate}\`
- **City / Origin:** ${p.city}
- **Artist / Collective:** ${p.collective}
- **Medium:** ${p.medium}
- **Dimensions:** ${p.dimensions}
- **Repository / Source:** ${p.repository}${safeSourceUrl ? `\n- **Origin Backlink:** [${safeSourceUrl}](${safeSourceUrl})` : ''}
- **Rights / License:** \`${rights.code}\` ([${rights.uri}](${rights.uri}))
${
  embeddedFile
    ? `- **Bundled Asset:** [${embeddedFile}](../assets/${embeddedFile})`
    : p.imagePath
      ? `- **External Asset:** \`${p.imagePath}\``
      : '- **Visual Mode:** Procedural vector study plate'
}

## Inscriptions

- **Original / Indonesian:** ${p.sloganId}
- **English Translation:** ${p.sloganEn}

## Curatorial Note

${p.description}
`;

    textFiles[`artworks/${slug}.md`] = formatFrontmatterAndBody(artworkFm, artworkBody);
  }

  // 7. assets/index.md (directory index MUST omit YAML frontmatter per OKF v0.3 rules)
  const assetIndexLines = assetIndexRows.map(
    (r) =>
      `- [${r.filename}](./${r.filename}) (${(r.sizeBytes / 1024).toFixed(1)} KB) · \`${r.license}\` · Artwork [${r.catalogCode}](../artworks/${r.artworkSlug}.md) · ${r.repository}`
  );
  textFiles['assets/index.md'] = `# Assets Manifest

All bundled archival scans and curated artwork images stored inside \`assets/\`.

${assetIndexLines.join('\n') || '- No binary image files bundled.'}
`;

  return { textFiles, binaryAssets };
}

/** Convenience wrapper returning Markdown text files map */
export function buildOkfBundleFiles(
  profile: ArchiveProfile,
  clusters: StrainCluster[],
  plates: ArchivePlate[]
): Record<string, string> {
  return buildOkfBundleData(profile, clusters, plates).textFiles;
}

/**
 * Generates an asset-complete OKF v0.3 ZIP bundle buffer containing all
 * Markdown dossiers + embedded image assets in assets/.
 */
export async function exportOkfZipBuffer(
  profile: ArchiveProfile,
  clusters: StrainCluster[],
  plates: ArchivePlate[],
  dirs?: { assetsImagesDir?: string; uploadsDir?: string }
): Promise<Buffer> {
  const { textFiles, binaryAssets } = buildOkfBundleData(profile, clusters, plates, dirs);
  const zip = new JSZip();
  for (const [relPath, content] of Object.entries(textFiles)) {
    zip.file(relPath, content);
  }
  for (const [assetPath, buf] of binaryAssets.entries()) {
    zip.file(assetPath, buf);
  }
  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

function normalizeOkfPath(rawPath: string): string | null {
  const forward = rawPath.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
  if (!forward || forward.includes('\0')) return null;
  const parts = forward.split('/').filter(Boolean);
  if (parts.some((seg) => seg === '..' || seg === '.')) {
    return null;
  }
  return parts.join('/');
}

/**
 * Safely unpacks an uploaded OKF v0.3 .zip buffer into Markdown files and
 * validated binary image assets, enforcing strict path, entry-count, and size limits.
 */
export async function unpackOkfZipSafely(zipBuffer: Buffer): Promise<{
  files: Array<{ path: string; content: string }>;
  assets: OkfExtractedAsset[];
}> {
  if (zipBuffer.length === 0 || zipBuffer.length > MAX_ZIP_COMPRESSED_BYTES) {
    throw new Error('OKF ZIP bundle must be between 1 byte and 25 MB.');
  }

  const zip = await JSZip.loadAsync(zipBuffer);
  const entryNames = Object.keys(zip.files);
  if (entryNames.length === 0 || entryNames.length > MAX_ZIP_ENTRIES) {
    throw new Error(`OKF ZIP bundle must contain between 1 and ${MAX_ZIP_ENTRIES} entries.`);
  }

  let totalTextBytes = 0;
  let totalAssetBytes = 0;
  const files: Array<{ path: string; content: string }> = [];
  const assets: OkfExtractedAsset[] = [];

  for (const name of entryNames) {
    const entry = zip.files[name];
    if (!entry || entry.dir) continue;
    const normalized = normalizeOkfPath(name);
    if (!normalized) {
      throw new Error(`Unsafe file path inside OKF bundle: "${name}".`);
    }
    if (normalized.startsWith('__MACOSX/')) continue;

    const lower = normalized.toLowerCase();
    if (lower.endsWith('.md')) {
      const content = await entry.async('string');
      totalTextBytes += Buffer.byteLength(content, 'utf8');
      if (totalTextBytes > MAX_ZIP_UNCOMPRESSED_TEXT_BYTES) {
        throw new Error('Extracted OKF Markdown contents exceed the 12 MB safety limit.');
      }
      files.push({ path: normalized, content });
      continue;
    }

    const assetMatch = /\.(avif|webp|png|jpe?g|gif)$/i.exec(lower);
    if (assetMatch) {
      const ext = assetMatch[1] === 'jpeg' ? 'jpg' : assetMatch[1];
      const buffer = await entry.async('nodebuffer');
      if (buffer.length === 0 || buffer.length > MAX_SINGLE_ASSET_BYTES) {
        throw new Error(`Asset "${normalized}" exceeds the 5 MB per-image limit.`);
      }
      totalAssetBytes += buffer.length;
      if (totalAssetBytes > MAX_ZIP_UNCOMPRESSED_ASSET_BYTES) {
        throw new Error('Extracted OKF image assets exceed the 50 MB bundle safety limit.');
      }
      if (!matchesAssetImageSignature(buffer, ext)) {
        throw new Error(`Asset "${normalized}" failed binary image signature validation.`);
      }
      assets.push({
        path: normalized,
        filename: path.posix.basename(normalized),
        ext,
        buffer,
      });
    }
  }

  if (files.length === 0) {
    throw new Error('No Markdown (.md) files found inside the OKF ZIP bundle.');
  }

  return { files, assets };
}

function splitFrontmatter(markdown: string): {
  hasFrontmatter: boolean;
  frontmatter: Record<string, unknown>;
  body: string;
} {
  const normalized = markdown.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) {
    return { hasFrontmatter: false, frontmatter: {}, body: normalized };
  }
  const endIdx = normalized.indexOf('\n---\n', 4);
  const endAlt = endIdx === -1 ? normalized.indexOf('\n---', 4) : endIdx;
  if (endAlt === -1) {
    return { hasFrontmatter: false, frontmatter: {}, body: normalized };
  }
  const yamlSlice = normalized.slice(4, endAlt);
  const bodyStart = endIdx !== -1 ? endIdx + 5 : endAlt + 4;
  const body = normalized.slice(bodyStart).trim();

  const parsed = YAML.parse(yamlSlice);
  const frontmatter =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  return { hasFrontmatter: true, frontmatter, body };
}

function extractMarkdownSection(body: string, headingTitle: string): string {
  const escaped = headingTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^##\\s+${escaped}\\s*\\n([\\s\\S]*?)(?=^##\\s+|$)`, 'im');
  const match = re.exec(body);
  return match ? match[1].trim() : '';
}

function stripSingleWrapperFolder<T extends { path: string }>(entries: T[]): T[] {
  const cleaned = entries
    .map((e) => {
      const norm = normalizeOkfPath(e.path);
      return norm ? { ...e, path: norm } : null;
    })
    .filter((e): e is T => Boolean(e));

  if (cleaned.length === 0) return [];
  const hasRootIndex = cleaned.some((e) => e.path.toLowerCase() === 'index.md');
  if (hasRootIndex) return cleaned;

  const firstSegments = new Set(cleaned.map((e) => e.path.split('/')[0]));
  if (firstSegments.size === 1) {
    const prefix = `${Array.from(firstSegments)[0]}/`;
    if (cleaned.every((e) => e.path.startsWith(prefix))) {
      return cleaned.map((e) => ({
        ...e,
        path: e.path.slice(prefix.length),
      }));
    }
  }
  return cleaned;
}

/**
 * Validates an OKF v0.3 bundle against structural, frontmatter, trust-timestamp,
 * relative-link, and extension namespace conformance rules.
 */
export function validateOkfBundleCompliance(
  textFiles: Record<string, string>,
  binaryAssets: Map<string, Buffer>
): { valid: boolean; errors: string[]; stats: { concepts: number; indexes: number; assets: number } } {
  const errors: string[] = [];
  let concepts = 0;
  let indexes = 0;

  if (!textFiles['index.md']) {
    errors.push('Missing root index.md.');
  } else {
    const root = splitFrontmatter(textFiles['index.md']);
    if (!root.hasFrontmatter) {
      errors.push('Root index.md must include YAML frontmatter.');
    }
    if (String(root.frontmatter.okf_version) !== '0.3') {
      errors.push(`Root index.md okf_version must be "0.3" (got "${root.frontmatter.okf_version}").`);
    }
    if (!cleanStr(root.frontmatter.title, 200)) {
      errors.push('Root index.md must define non-empty title.');
    }
    for (const k of Object.keys(root.frontmatter)) {
      if (!STANDARD_ROOT_KEYS.has(k) && !isAllowedExtensionKey(k)) {
        errors.push(`Root index.md contains non-standard key "${k}" outside x-* extension namespace.`);
      }
    }
  }

  for (const [relPath, content] of Object.entries(textFiles)) {
    const lower = relPath.toLowerCase();
    const { hasFrontmatter, frontmatter, body } = splitFrontmatter(content);

    // Subdirectory index.md and log.md must omit YAML frontmatter
    if ((lower !== 'index.md' && lower.endsWith('/index.md')) || lower.endsWith('log.md')) {
      indexes += 1;
      if (hasFrontmatter) {
        errors.push(`Reserved file "${relPath}" must NOT contain YAML frontmatter.`);
      }
    } else if (lower !== 'index.md' && lower.endsWith('.md')) {
      concepts += 1;
      if (!hasFrontmatter) {
        errors.push(`Concept file "${relPath}" is missing YAML frontmatter.`);
        continue;
      }
      if (!cleanStr(frontmatter.type, 60)) {
        errors.push(`Concept file "${relPath}" is missing mandatory "type" field.`);
      }
      if (!cleanStr(frontmatter.title, 200)) {
        errors.push(`Concept file "${relPath}" is missing "title" field.`);
      }
      if (frontmatter.status !== undefined && !ALLOWED_OKF_STATUS.has(String(frontmatter.status))) {
        errors.push(
          `Concept file "${relPath}" has invalid OKF status "${frontmatter.status}" (expected draft|stable|deprecated).`
        );
      }
      for (const k of Object.keys(frontmatter)) {
        if (!STANDARD_CONCEPT_KEYS.has(k) && !isAllowedExtensionKey(k)) {
          errors.push(
            `Concept file "${relPath}" has non-standard top-level key "${k}" outside x-* extension namespace.`
          );
        }
      }
      const gen = frontmatter.generated as { by?: unknown; at?: unknown } | undefined;
      const ver = frontmatter.verified as { by?: unknown; at?: unknown } | undefined;
      if (!gen || typeof gen.by !== 'string' || typeof gen.at !== 'string') {
        errors.push(`Concept file "${relPath}" is missing valid generated.{by, at} provenance.`);
      }
      if (!ver || typeof ver.by !== 'string' || typeof ver.at !== 'string') {
        errors.push(`Concept file "${relPath}" is missing valid verified.{by, at} trust record.`);
      } else if (gen && typeof gen.at === 'string' && Date.parse(ver.at) < Date.parse(gen.at)) {
        errors.push(`Concept file "${relPath}" verified.at precedes generated.at.`);
      }
    }

    // Verify all relative Markdown links resolve to an existing bundle file or asset
    const dir = path.posix.dirname(relPath);
    const linkRe = /!?\[[^\]]*\]\(([^)]+)\)/g;
    let m: RegExpExecArray | null;
    while ((m = linkRe.exec(body)) !== null) {
      const target = m[1].split('#')[0].trim();
      if (!target || target.startsWith('http://') || target.startsWith('https://')) continue;
      const resolved = path.posix.normalize(dir === '.' ? target : path.posix.join(dir, target));
      if (!textFiles[resolved] && !binaryAssets.has(resolved)) {
        errors.push(`Broken relative link in "${relPath}": "${target}" -> "${resolved}".`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: { concepts, indexes, assets: binaryAssets.size },
  };
}

export interface OkfImportValidationDeps {
  validateProfilePayload: (
    body: Record<string, unknown>
  ) => { ok: true; data: ArchiveProfile } | { ok: false; error: string };
  validateSafeImagePath: (
    raw: unknown
  ) => { ok: true; value?: string } | { ok: false; error: string };
  assetsImagesDir?: string;
  uploadsDir?: string;
}

export function parseOkfFilesToArchive(
  rawFiles: Array<{ path: string; content: string }>,
  deps: OkfImportValidationDeps,
  rawAssets: OkfExtractedAsset[] = []
): { profile: ArchiveProfile; clusters: StrainCluster[]; plates: ArchivePlate[] } {
  const combined = stripSingleWrapperFolder([
    ...rawFiles
      .filter((f) => f && typeof f.path === 'string' && typeof f.content === 'string')
      .map((f) => ({ kind: 'md' as const, path: f.path, content: f.content })),
    ...rawAssets.map((a) => ({ kind: 'asset' as const, path: a.path, asset: a })),
  ]);

  const files = combined.filter((e): e is { kind: 'md'; path: string; content: string } => e.kind === 'md');
  const assetEntries = combined.filter((e): e is { kind: 'asset'; path: string; asset: OkfExtractedAsset } => e.kind === 'asset');

  if (files.length === 0) {
    throw new Error('OKF bundle contains no valid file paths.');
  }

  // Build map of bundled assets -> local paths (matching built-in scans or persisting to data/uploads/)
  const assetsImagesDir = path.resolve(
    deps.assetsImagesDir ?? path.resolve(process.cwd(), 'src/assets/images')
  );
  const uploadsDir = path.resolve(
    deps.uploadsDir ?? path.resolve(process.cwd(), 'data/uploads')
  );
  const resolvedAssetPathMap = new Map<string, string>();

  for (const item of assetEntries) {
    const baseName = path.posix.basename(item.path);
    const safeName = baseName.replace(/[^a-zA-Z0-9._-]/g, '-');
    if (!safeName || safeName.includes('..')) continue;

    // If identical to built-in archival scan, keep clean /src/assets/images/* path
    const builtInPath = path.resolve(assetsImagesDir, safeName);
    if (
      builtInPath.startsWith(assetsImagesDir + path.sep) &&
      fs.existsSync(builtInPath) &&
      fs.readFileSync(builtInPath).equals(item.asset.buffer)
    ) {
      resolvedAssetPathMap.set(item.path.toLowerCase(), `/src/assets/images/${safeName}`);
      resolvedAssetPathMap.set(baseName.toLowerCase(), `/src/assets/images/${safeName}`);
      continue;
    }

    // Otherwise restore custom image safely into data/uploads/
    fs.mkdirSync(uploadsDir, { recursive: true });
    const destPath = path.resolve(uploadsDir, safeName);
    if (destPath.startsWith(uploadsDir + path.sep)) {
      fs.writeFileSync(destPath, item.asset.buffer);
      resolvedAssetPathMap.set(item.path.toLowerCase(), `/uploads/${safeName}`);
      resolvedAssetPathMap.set(baseName.toLowerCase(), `/uploads/${safeName}`);
    }
  }

  const rootIndex = files.find((f) => f.path.toLowerCase() === 'index.md');
  if (!rootIndex) {
    throw new Error('OKF bundle is missing a root index.md file.');
  }

  const { frontmatter: rootFm } = splitFrontmatter(rootIndex.content);
  const okfVersion = cleanStr(String(rootFm.okf_version ?? ''), 20);
  if (!okfVersion || !okfVersion.startsWith('0.')) {
    throw new Error('Root index.md must declare a supported okf_version (e.g. "0.3").');
  }

  const extProfile =
    rootFm['x-spora-profile'] && typeof rootFm['x-spora-profile'] === 'object'
      ? (rootFm['x-spora-profile'] as Record<string, unknown>)
      : {};

  const currentYear = new Date().getFullYear();
  const rawProfileInput: Record<string, unknown> = {
    siteTitle: extProfile.siteTitle ?? rootFm.title ?? 'IMPORTED OKF ARCHIVE',
    subtitleEn: extProfile.subtitleEn ?? 'OKF v0.3 Curated Archive',
    subtitleId: extProfile.subtitleId ?? extProfile.subtitleEn ?? 'Arsip Terkurasi OKF v0.3',
    curatorName:
      extProfile.curatorName ?? rootFm['x-spora-curator'] ?? rootFm.curator ?? 'Curator',
    sourceCreditEn:
      extProfile.sourceCreditEn ??
      (rootFm.license ? `License: ${String(rootFm.license)}` : undefined),
    sourceCreditId: extProfile.sourceCreditId ?? extProfile.sourceCreditEn,
    aboutLeadEn: extProfile.aboutLeadEn ?? rootFm.description,
    aboutLeadId: extProfile.aboutLeadId ?? extProfile.aboutLeadEn ?? rootFm.description,
    aboutBodyEn: extProfile.aboutBodyEn,
    aboutBodyId: extProfile.aboutBodyId,
    spanStart: extProfile.spanStart ?? currentYear - 10,
    spanEnd: extProfile.spanEnd ?? currentYear,
    defaultYear: extProfile.defaultYear ?? extProfile.spanEnd ?? currentYear,
    milestones: Array.isArray(extProfile.milestones)
      ? (extProfile.milestones as TimelineMilestone[])
      : [],
  };

  const profileRes = deps.validateProfilePayload(rawProfileInput);
  if (!profileRes.ok) {
    throw new Error(`Invalid OKF root profile: ${profileRes.error}`);
  }
  const profile = profileRes.data;

  const seriesFiles = files.filter(
    (f) =>
      f.path.toLowerCase().startsWith('series/') &&
      f.path.toLowerCase().endsWith('.md') &&
      !f.path.toLowerCase().endsWith('/index.md') &&
      !f.path.toLowerCase().endsWith('/log.md')
  );

  if (seriesFiles.length === 0 || seriesFiles.length > 60) {
    throw new Error('OKF bundle must contain between 1 and 60 series files inside series/*.md.');
  }

  const sanitizeVec3 = (
    raw: unknown,
    fallback: [number, number, number]
  ): [number, number, number] => {
    if (!Array.isArray(raw) || raw.length !== 3) return fallback;
    const vals = raw.map((n, idx) => {
      const num = Number(n);
      return Number.isFinite(num) ? Math.max(-50, Math.min(50, num)) : fallback[idx];
    });
    return [vals[0], vals[1], vals[2]];
  };

  const sanitizeCurve = (raw: unknown, peakYear: number): Record<number, number> => {
    const out: Record<number, number> = {};
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
        const yr = Number(k);
        const val = Number(v);
        if (Number.isInteger(yr) && yr >= 1000 && yr <= 2100 && Number.isFinite(val)) {
          out[yr] = Math.max(0.05, Math.min(1, Number(val.toFixed(2))));
        }
      }
    }
    if (Object.keys(out).length === 0) {
      out[profile.spanStart] = 0.5;
      out[peakYear] = 1.0;
      out[profile.spanEnd] = 0.8;
    }
    return out;
  };

  const clusters: StrainCluster[] = [];
  const clusterIds = new Set<string>();

  for (let i = 0; i < seriesFiles.length; i++) {
    const { frontmatter: fm, body } = splitFrontmatter(seriesFiles[i].content);
    const ext =
      fm['x-spora-cluster'] && typeof fm['x-spora-cluster'] === 'object'
        ? (fm['x-spora-cluster'] as Record<string, unknown>)
        : {};
    const fallbackSlug = seriesFiles[i].path.replace(/^series\//i, '').replace(/\.md$/i, '');
    const id = safeSlug(cleanStr(ext.id ?? fm.id ?? fallbackSlug, 48), `series-${i + 1}`);
    if (clusterIds.has(id)) continue;
    clusterIds.add(id);

    const peakYear = Number.isInteger(Number(ext.peakYear))
      ? Math.max(1000, Math.min(2100, Number(ext.peakYear)))
      : profile.defaultYear;
    const rawPos =
      ext.positions && typeof ext.positions === 'object'
        ? (ext.positions as Record<string, unknown>)
        : {};

    const bodySummary = extractMarkdownSection(body, 'Curatorial Summary');
    const bodyDivergence = extractMarkdownSection(body, 'Taxonomy Divergence');

    clusters.push({
      id,
      index: Number.isInteger(Number(ext.index)) ? Number(ext.index) : clusters.length + 1,
      archiveLabel:
        cleanStr(ext.archiveLabel, 60).toUpperCase() ||
        cleanStr(fm.title, 60).toUpperCase() ||
        id.toUpperCase(),
      archiveTitle: cleanStr(fm.title, 140) || cleanStr(ext.archiveLabel, 140) || id,
      machineLabel: cleanStr(ext.machineLabel, 60).toLowerCase() || 'visual motif',
      sheetCount: Math.max(0, Math.min(1000000, Math.round(Number(ext.sheetCount) || 0))),
      datedCount: Math.max(0, Math.min(1000000, Math.round(Number(ext.datedCount) || 0))),
      undatedCount: Math.max(0, Math.min(1000000, Math.round(Number(ext.undatedCount) || 0))),
      peakYear,
      originCity: cleanStr(ext.originCity, 100) || 'Studio',
      summary:
        cleanStr(bodySummary, 1000) ||
        cleanStr(fm.description, 1000) ||
        cleanStr(ext.summary, 1000) ||
        'Curated OKF v0.3 artwork series.',
      taxonomyDivergence:
        cleanStr(bodyDivergence, 1200) ||
        cleanStr(ext.taxonomyDivergence, 1200) ||
        'Curatorial classification compared with machine visual labeling.',
      radius: Math.max(1.0, Math.min(2.4, Number(ext.radius) || 1.5)),
      positions: {
        archive: sanitizeVec3(rawPos.archive, [
          Math.cos(i) * 3,
          ((i % 3) - 1) * 1.5,
          Math.sin(i) * 2.5,
        ]),
        machine: sanitizeVec3(rawPos.machine, [
          Math.sin(i) * 3,
          ((i % 3) - 1) * 1.5,
          Math.cos(i) * 2.5,
        ]),
        timeline: sanitizeVec3(rawPos.timeline, [i * 1.5 - 4, 0, Math.sin(i) * 1.5]),
      },
      persistenceCurve: sanitizeCurve(ext.persistenceCurve, peakYear),
      connections: Array.isArray(ext.connections)
        ? ext.connections.filter((x): x is string => typeof x === 'string')
        : [],
      atlasTileRange:
        Array.isArray(ext.atlasTileRange) && ext.atlasTileRange.length === 2
          ? [
              Math.max(0, Math.min(63, Math.round(Number(ext.atlasTileRange[0]) || 0))),
              Math.max(0, Math.min(63, Math.round(Number(ext.atlasTileRange[1]) || 7))),
            ]
          : [(i * 5) % 56, ((i * 5) % 56) + 7],
    });
  }

  clusters.sort((a, b) => a.index - b.index);
  clusters.forEach((c, idx) => {
    c.index = idx + 1;
    c.connections = c.connections.filter((cid) => cid !== c.id && clusterIds.has(cid));
  });

  const artworkFiles = files.filter(
    (f) =>
      f.path.toLowerCase().startsWith('artworks/') &&
      f.path.toLowerCase().endsWith('.md') &&
      !f.path.toLowerCase().endsWith('/index.md') &&
      !f.path.toLowerCase().endsWith('/log.md')
  );

  if (artworkFiles.length > 1000) {
    throw new Error('OKF bundle exceeds maximum limit of 1,000 artworks.');
  }

  const plates: ArchivePlate[] = [];
  const seenCodes = new Set<string>();
  const clusterPlateTotals = new Map<string, { total: number; dated: number; undated: number }>();

  for (let i = 0; i < artworkFiles.length; i++) {
    const { frontmatter: fm, body } = splitFrontmatter(artworkFiles[i].content);
    const ext =
      fm['x-spora-artwork'] && typeof fm['x-spora-artwork'] === 'object'
        ? (fm['x-spora-artwork'] as Record<string, unknown>)
        : {};

    const targetCluster = clusterIds.has(String(ext.clusterId))
      ? String(ext.clusterId)
      : clusters[0].id;

    let code =
      cleanStr(ext.catalogCode ?? fm.catalog_code, 40).toUpperCase() ||
      `OKF-${String(i + 1).padStart(3, '0')}`;
    if (seenCodes.has(code)) code = `${code}-${i + 1}`;
    seenCodes.add(code);

    // Resolve imagePath: prefer bundled binary asset if present in ZIP, else validate existing path/URL
    let resolvedImgPath: string | undefined;
    if (typeof ext.assetRef === 'string') {
      const refNorm = path.posix
        .normalize(path.posix.join('artworks', ext.assetRef))
        .toLowerCase();
      const baseRef = path.posix.basename(refNorm);
      resolvedImgPath = resolvedAssetPathMap.get(refNorm) ?? resolvedAssetPathMap.get(baseRef);
    }
    if (!resolvedImgPath) {
      const imgCheck = deps.validateSafeImagePath(ext.imagePath);
      if (imgCheck.ok) resolvedImgPath = imgCheck.value;
    }

    const motifRaw = String(ext.proceduralMotif ?? 'banner');
    const motif = ALLOWED_MOTIFS.has(motifRaw) ? (motifRaw as ProceduralMotif) : 'banner';
    const inkRaw = String(ext.accentInk ?? 'crimson');
    const ink = ALLOWED_INKS.has(inkRaw)
      ? (inkRaw as ArchivePlate['accentInk'])
      : 'crimson';

    const yearVal =
      ext.year !== undefined &&
      ext.year !== null &&
      ext.year !== '' &&
      Number.isInteger(Number(ext.year))
        ? Math.max(1000, Math.min(2100, Number(ext.year)))
        : null;
    const monthVal =
      ext.month !== undefined &&
      ext.month !== null &&
      ext.month !== '' &&
      Number.isInteger(Number(ext.month))
        ? Math.max(1, Math.min(12, Number(ext.month)))
        : null;
    const dated = typeof ext.dated === 'boolean' ? ext.dated : yearVal !== null || monthVal !== null;

    const bodyNote = extractMarkdownSection(body, 'Curatorial Note');
    const title = cleanStr(fm.title, 180) || `Artwork ${i + 1}`;
    const firstSource =
      Array.isArray(fm.sources) && fm.sources[0] && typeof fm.sources[0] === 'object'
        ? (fm.sources[0] as Record<string, unknown>)
        : undefined;
    const sourceRepo =
      typeof firstSource?.['x-spora-repository'] === 'string'
        ? firstSource['x-spora-repository']
        : typeof firstSource?.repository === 'string'
          ? firstSource.repository
          : '';
    const parsedSourceUrl = getSafeExternalUrl(
      typeof ext.sourceUrl === 'string'
        ? ext.sourceUrl
        : typeof firstSource?.url === 'string'
          ? firstSource.url
          : undefined
    );
    const repositoryText = cleanStr(ext.repository || sourceRepo, 180) || profile.siteTitle;
    const parsedRightsUri =
      getSafeExternalUrl(
        typeof ext.rightsUri === 'string'
          ? ext.rightsUri
          : typeof firstSource?.['x-spora-rights-uri'] === 'string'
            ? firstSource['x-spora-rights-uri']
            : undefined
      ) ?? inferDefaultRightsUri(repositoryText);

    const counts = clusterPlateTotals.get(targetCluster) ?? { total: 0, dated: 0, undated: 0 };
    counts.total += 1;
    if (dated) counts.dated += 1;
    else counts.undated += 1;
    clusterPlateTotals.set(targetCluster, counts);

    plates.push({
      id: safeSlug(cleanStr(ext.id ?? fm.id, 60), `plate-${i + 1}`),
      clusterId: targetCluster,
      catalogCode: code,
      title,
      sloganId: cleanStr(ext.sloganId, 280) || title,
      sloganEn: cleanStr(ext.sloganEn, 280) || cleanStr(ext.sloganId, 280) || title,
      year: yearVal,
      month: monthVal,
      dated,
      city: cleanStr(ext.city, 120) || 'Studio',
      collective: cleanStr(ext.collective, 140) || profile.curatorName,
      medium: cleanStr(ext.medium, 180) || 'Mixed media',
      dimensions: cleanStr(ext.dimensions, 80) || '50 × 70 cm',
      repository: repositoryText,
      rightsUri: parsedRightsUri,
      ...(parsedSourceUrl ? { sourceUrl: parsedSourceUrl } : {}),
      description:
        cleanStr(bodyNote, 2000) ||
        cleanStr(fm.description, 2000) ||
        'Imported OKF v0.3 artwork entry.',
      imagePath: resolvedImgPath,
      proceduralMotif: motif,
      accentInk: ink,
    });
  }

  for (const c of clusters) {
    const counts = clusterPlateTotals.get(c.id);
    if (counts && c.sheetCount === 0) {
      c.sheetCount = counts.total;
      c.datedCount = counts.dated;
      c.undatedCount = counts.undated;
    }
  }

  return { profile, clusters, plates };
}
