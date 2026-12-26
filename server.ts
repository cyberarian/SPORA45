import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import {
  authenticateAdmin,
  checkLoginRateLimit,
  claimInitialAdmin,
  clearFailedLogins,
  getAdminAuthStatus,
  recordFailedLogin,
  requireAdmin,
  revokeSessionFromHeader,
  verifySessionFromHeader,
} from './server/auth.ts';
import type { AuthenticatedRequest } from './server/auth.ts';
import {
  UPLOADS_DIR,
  closeDb,
  createClusterRecord,
  createPlateRecord,
  deleteClusterRecord,
  deletePlateRecord,
  getArchiveProfile,
  getArchiveSummaryFromDb,
  getClusterById,
  getDb,
  getPlateById,
  listClusters,
  listPlates,
  replaceArchiveCollection,
  updateArchiveProfile,
  updateClusterRecord,
  updatePlateRecord,
} from './server/db.ts';
import type { PlateInput, UpdateClusterInput } from './server/db.ts';
import {
  ARCHIVE_PLATES,
  DEFAULT_ARCHIVE_PROFILE,
  STRAIN_CLUSTERS,
  inferDefaultRightsUri,
} from './src/data/reformasiArchive.ts';
import {
  exportOkfZipBuffer,
  parseOkfFilesToArchive,
  unpackOkfZipSafely,
} from './server/okf.ts';
import type { OkfExtractedAsset } from './server/okf.ts';
import {
  buildArchiveDublinCoreJsonLd,
  buildArchiveDublinCoreXml,
  buildPlateJsonLd,
} from './server/standards.ts';
import type {
  ArchivePlate,
  ArchiveProfile,
  ProceduralMotif,
  StrainCluster,
  TimelineMilestone,
} from './src/data/reformasiArchive.ts';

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

const ALLOWED_IMAGE_MIME: Record<string, string> = {
  'image/avif': 'avif',
  'image/webp': 'webp',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/gif': 'gif',
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function slugifyId(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

function validateSafeImagePath(raw: unknown): { ok: true; value?: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: undefined };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Image path must be a string.' };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (trimmed.length > 500) {
    return { ok: false, error: 'Image path is too long.' };
  }

  // Allow curated local assets or uploaded files (strict filename check, no path traversal)
  if (trimmed.startsWith('/src/assets/images/')) {
    if (
      trimmed.includes('..') ||
      !/^\/src\/assets\/images\/[a-zA-Z0-9._-]+\.(avif|webp|png|jpg|jpeg|gif)$/i.test(trimmed)
    ) {
      return { ok: false, error: 'Invalid local archival asset path.' };
    }
    return { ok: true, value: trimmed };
  }

  if (trimmed.startsWith('/uploads/')) {
    if (
      trimmed.includes('..') ||
      !/^\/uploads\/[a-zA-Z0-9._-]+\.(avif|webp|png|jpg|jpeg|gif)$/i.test(trimmed)
    ) {
      return { ok: false, error: 'Invalid uploaded artwork path.' };
    }
    return { ok: true, value: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'External image URLs must use https://.' };
    }
    return { ok: true, value: trimmed };
  } catch {
    return {
      ok: false,
      error: 'Image path must be an uploaded /uploads/* file, /src/assets/images/* asset, or https:// URL.',
    };
  }
}

function validateSafeExternalUrl(
  raw: unknown,
  fieldLabel = 'Origin URL'
): { ok: true; value?: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === '') {
    return { ok: true, value: undefined };
  }
  if (typeof raw !== 'string') {
    return { ok: false, error: `${fieldLabel} must be a string.` };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (trimmed.length > 1000) {
    return { ok: false, error: `${fieldLabel} must be at most 1,000 characters.` };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: `${fieldLabel} must begin with https:// or http://.` };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: `${fieldLabel} must be a valid https:// or http:// web link.` };
  }
}

function validatePlatePayload(
  body: Record<string, unknown>
): { ok: true; data: PlateInput } | { ok: false; error: string } {
  const clusterId = cleanText(body.clusterId, 60);
  if (!clusterId || !getClusterById(clusterId)) {
    return { ok: false, error: 'Valid artwork cluster is required.' };
  }

  const catalogCode = cleanText(body.catalogCode, 40).toUpperCase();
  if (!/^[A-Z0-9._-]{2,40}$/.test(catalogCode)) {
    return {
      ok: false,
      error: 'Catalog code must be 2–40 uppercase letters, digits, hyphens, or dots.',
    };
  }

  const title = cleanText(body.title, 180);
  if (title.length < 2) {
    return { ok: false, error: 'Title must be at least 2 characters.' };
  }

  const sloganId = cleanText(body.sloganId, 280) || title;
  const sloganEn = cleanText(body.sloganEn, 280) || sloganId;

  let yearVal: number | null = null;
  if (body.year !== undefined && body.year !== null && body.year !== '') {
    const yearNum = Number(body.year);
    if (!Number.isInteger(yearNum) || yearNum < 1000 || yearNum > 2100) {
      return { ok: false, error: 'Year must be an integer between 1000 and 2100 when provided.' };
    }
    yearVal = yearNum;
  }

  let monthVal: number | null = null;
  if (body.month !== undefined && body.month !== null && body.month !== '') {
    const monthNum = Number(body.month);
    if (!Number.isInteger(monthNum) || monthNum < 1 || monthNum > 12) {
      return { ok: false, error: 'Month must be an integer between 1 and 12 when provided.' };
    }
    monthVal = monthNum;
  }

  const dated =
    typeof body.dated === 'boolean' ? body.dated : yearVal !== null || monthVal !== null;
  const city = cleanText(body.city, 120) || 'Studio Archive';
  const collective = cleanText(body.collective, 140) || 'Independent Artist';
  const medium = cleanText(body.medium, 180) || 'Mixed media';
  const dimensions = cleanText(body.dimensions, 80) || '60 × 45 cm';
  const repository = cleanText(body.repository, 180) || 'Curated Archive';
  const rightsCheck = validateSafeExternalUrl(body.rightsUri, 'Rights / License URI');
  if (!rightsCheck.ok) return rightsCheck;
  const resolvedRightsUri = rightsCheck.value ?? inferDefaultRightsUri(repository);
  const sourceUrlCheck = validateSafeExternalUrl(body.sourceUrl, 'Origin URL');
  if (!sourceUrlCheck.ok) return sourceUrlCheck;
  const description = cleanText(body.description, 2000);
  if (description.length < 5) {
    return { ok: false, error: 'Curatorial note must be at least 5 characters.' };
  }

  const imgCheck = validateSafeImagePath(body.imagePath);
  if (!imgCheck.ok) return imgCheck;

  const motifRaw = cleanText(body.proceduralMotif, 30) || 'barricade';
  if (!ALLOWED_MOTIFS.has(motifRaw)) {
    return { ok: false, error: 'Invalid fallback motif selection.' };
  }

  const inkRaw = cleanText(body.accentInk, 20) || 'crimson';
  if (!ALLOWED_INKS.has(inkRaw)) {
    return { ok: false, error: 'Invalid accent ink selection.' };
  }

  return {
    ok: true,
    data: {
      clusterId,
      catalogCode,
      title,
      sloganId,
      sloganEn,
      year: yearVal,
      month: monthVal,
      dated,
      city,
      collective,
      medium,
      dimensions,
      repository,
      rightsUri: resolvedRightsUri,
      sourceUrl: sourceUrlCheck.value,
      description,
      imagePath: imgCheck.value,
      proceduralMotif: motifRaw as ProceduralMotif,
      accentInk: inkRaw as ArchivePlate['accentInk'],
    },
  };
}

function validateClusterPayload(
  body: Record<string, unknown>
): { ok: true; data: UpdateClusterInput } | { ok: false; error: string } {
  const archiveLabel = cleanText(body.archiveLabel, 60).toUpperCase();
  const archiveTitle = cleanText(body.archiveTitle, 140);
  const machineLabel = cleanText(body.machineLabel, 60).toLowerCase();
  const originCity = cleanText(body.originCity, 100) || 'Studio Collection';
  const summary = cleanText(body.summary, 1000);
  const taxonomyDivergence = cleanText(body.taxonomyDivergence, 1200) || summary;
  const peakYear = Number(body.peakYear);

  if (archiveLabel.length < 2 || archiveTitle.length < 2 || machineLabel.length < 2) {
    return { ok: false, error: 'Archive label, title, and visual tag are required.' };
  }
  if (!Number.isInteger(peakYear) || peakYear < 1000 || peakYear > 2100) {
    return { ok: false, error: 'Peak year must be an integer between 1000 and 2100.' };
  }
  if (summary.length < 5) {
    return { ok: false, error: 'Cluster summary must be at least 5 characters.' };
  }

  let sheetCount: number | undefined;
  if (body.sheetCount !== undefined && body.sheetCount !== '') {
    const parsedCount = Number(body.sheetCount);
    if (!Number.isFinite(parsedCount) || parsedCount < 0 || parsedCount > 1000000) {
      return { ok: false, error: 'Work count must be between 0 and 1,000,000.' };
    }
    sheetCount = Math.round(parsedCount);
  }

  let radius: number | undefined;
  if (body.radius !== undefined && body.radius !== '') {
    const parsedRad = Number(body.radius);
    if (!Number.isFinite(parsedRad) || parsedRad < 1.0 || parsedRad > 2.4) {
      return { ok: false, error: 'Cluster scale radius must be between 1.0 and 2.4.' };
    }
    radius = Number(parsedRad.toFixed(2));
  }

  let connections: string[] | undefined;
  if (Array.isArray(body.connections)) {
    connections = body.connections
      .filter((x): x is string => typeof x === 'string')
      .map((x) => x.trim())
      .filter((x) => x.length > 0 && Boolean(getClusterById(x)));
  }

  return {
    ok: true,
    data: {
      archiveLabel,
      archiveTitle,
      machineLabel,
      originCity,
      peakYear,
      summary,
      taxonomyDivergence,
      sheetCount,
      radius,
      connections,
    },
  };
}

function validateProfilePayload(
  body: Record<string, unknown>
): { ok: true; data: ArchiveProfile } | { ok: false; error: string } {
  const siteTitle = cleanText(body.siteTitle, 80);
  if (siteTitle.length < 2) {
    return { ok: false, error: 'Archive title must be at least 2 characters.' };
  }
  const spanStart = Number(body.spanStart);
  const spanEnd = Number(body.spanEnd);
  const defaultYear = Number(body.defaultYear);
  if (!Number.isInteger(spanStart) || !Number.isInteger(spanEnd) || spanStart > spanEnd) {
    return { ok: false, error: 'Start year must be less than or equal to end year.' };
  }
  if (spanStart < 1000 || spanEnd > 2100) {
    return { ok: false, error: 'Year span must be between 1000 and 2100.' };
  }

  const clampedDefaultYear = Number.isInteger(defaultYear)
    ? Math.min(spanEnd, Math.max(spanStart, defaultYear))
    : spanEnd;

  const rawMilestones = Array.isArray(body.milestones) ? body.milestones : [];
  const milestones: TimelineMilestone[] = rawMilestones
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
    .map((m) => ({
      year: Math.min(spanEnd, Math.max(spanStart, Math.round(Number(m.year) || spanStart))),
      label: cleanText(m.label, 80) || String(m.year || spanStart),
      labelId: cleanText(m.labelId, 80) || undefined,
      context: cleanText(m.context, 260) || '',
      contextId: cleanText(m.contextId, 260) || undefined,
    }))
    .sort((a, b) => a.year - b.year)
    .slice(0, 24);

  if (milestones.length === 0) {
    milestones.push(
      { year: spanStart, label: `${spanStart} Opening`, context: 'Opening era of the collection.' },
      { year: spanEnd, label: `${spanEnd} Present`, context: 'Latest curated works.' }
    );
  }

  const subtitleEn = cleanText(body.subtitleEn, 140) || 'Curated 3D Artwork Archive';
  const subtitleId = cleanText(body.subtitleId, 140) || subtitleEn;
  const curatorName = cleanText(body.curatorName, 120) || 'Curator';
  const sourceCreditEn = cleanText(body.sourceCreditEn, 240) || `Curated by ${curatorName}`;
  const sourceCreditId = cleanText(body.sourceCreditId, 240) || sourceCreditEn;
  const aboutLeadEn =
    cleanText(body.aboutLeadEn, 600) ||
    `${siteTitle} is a living 3D spatial archive mapping interconnected visual series across time.`;
  const aboutLeadId = cleanText(body.aboutLeadId, 600) || aboutLeadEn;
  const aboutBodyEn =
    cleanText(body.aboutBodyEn, 1000) ||
    'Works are organized into thematic constellations comparing curatorial classification with computer-vision visual similarity.';
  const aboutBodyId = cleanText(body.aboutBodyId, 1000) || aboutBodyEn;

  return {
    ok: true,
    data: {
      siteTitle,
      subtitleEn,
      subtitleId,
      curatorName,
      sourceCreditEn,
      sourceCreditId,
      aboutLeadEn,
      aboutLeadId,
      aboutBodyEn,
      aboutBodyId,
      spanStart,
      spanEnd,
      defaultYear: clampedDefaultYear,
      milestones,
    },
  };
}

function listUploadedArtworkUrls(): string[] {
  try {
    if (!fs.existsSync(UPLOADS_DIR)) return [];
    return fs
      .readdirSync(UPLOADS_DIR)
      .filter((f) => /\.(avif|webp|png|jpe?g|gif)$/i.test(f))
      .sort()
      .map((f) => `/uploads/${f}`);
  } catch {
    return [];
  }
}

async function createServer() {
  getDb();

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '32mb' }));

  // Baseline security & modern asset caching headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    if (req.secure || req.headers['x-forwarded-proto'] === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    // Report-only CSP baseline: observe violations before enforcing
    res.setHeader(
      'Content-Security-Policy-Report-Only',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' ws: wss:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
    );

    if (req.path.endsWith('.avif')) {
      res.type('image/avif');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (req.path.endsWith('.webp')) {
      res.type('image/webp');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (req.path.startsWith('/uploads/')) {
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    } else if (req.path.startsWith('/api/admin')) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  // Serve user-uploaded artwork files cleanly from data/uploads/
  app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: false }));

  // --- Public Archive Endpoints ---
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', database: 'node:sqlite' });
  });

  app.get('/api/archive', (_req: Request, res: Response) => {
    const clusters = listClusters();
    const plates = listPlates();
    const summary = getArchiveSummaryFromDb();
    const profile = getArchiveProfile();
    res.json({ clusters, plates, summary, profile });
  });

  const getRequestOriginBase = (req: Request): string => {
    const rawHost = req.get('host');
    if (!rawHost || !/^[a-zA-Z0-9.:_-]{1,120}$/.test(rawHost)) return '';
    const proto = req.protocol === 'https' ? 'https' : 'http';
    return `${proto}://${rawHost}`;
  };

  app.get('/api/plates', (req: Request, res: Response) => {
    const clusterId =
      typeof req.query.clusterId === 'string' ? req.query.clusterId.trim() : undefined;
    const plates = listPlates(clusterId || undefined);
    res.json({ plates });
  });

  const servePlateJsonLd = (plateId: string, req: Request, res: Response) => {
    const plate = getPlateById(plateId);
    if (!plate) {
      res.status(404).json({ error: 'Artwork item not found.' });
      return;
    }
    const cluster = getClusterById(plate.clusterId) ?? undefined;
    const profile = getArchiveProfile();
    const doc = buildPlateJsonLd(plate, cluster, profile, getRequestOriginBase(req));
    res.setHeader('Content-Type', 'application/ld+json; charset=utf-8');
    res.send(JSON.stringify(doc, null, 2));
  };

  app.get('/api/plates/:id/jsonld', (req: Request, res: Response) => {
    servePlateJsonLd(String(req.params.id), req, res);
  });

  app.get('/api/plates/:id.jsonld', (req: Request, res: Response) => {
    servePlateJsonLd(String(req.params.id), req, res);
  });

  app.get('/api/plates/:id', (req: Request, res: Response) => {
    const rawId = String(req.params.id);
    if (rawId.endsWith('.jsonld')) {
      servePlateJsonLd(rawId.slice(0, -'.jsonld'.length), req, res);
      return;
    }
    const plate = getPlateById(rawId);
    if (!plate) {
      res.status(404).json({ error: 'Artwork item not found.' });
      return;
    }
    res.json({ plate });
  });

  app.get('/api/archive/export-dublincore', (req: Request, res: Response) => {
    const profile = getArchiveProfile();
    const clusters = listClusters();
    const plates = listPlates();
    const slug = slugifyId(profile.siteTitle) || 'spora-archive';
    const format = typeof req.query.format === 'string' ? req.query.format.trim().toLowerCase() : 'jsonld';

    res.setHeader('Cache-Control', 'no-store');
    if (format === 'xml') {
      const xml = buildArchiveDublinCoreXml(profile, clusters, plates);
      res.setHeader('Content-Type', 'application/rdf+xml; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${slug}-dublin-core.xml"`);
      res.send(xml);
      return;
    }

    const doc = buildArchiveDublinCoreJsonLd(profile, clusters, plates, getRequestOriginBase(req));
    res.setHeader('Content-Type', 'application/ld+json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${slug}-dublin-core.jsonld"`);
    res.send(JSON.stringify(doc, null, 2));
  });

  // --- Admin Auth Endpoints ---
  app.get('/api/admin/status', (req: Request, res: Response) => {
    const status = getAdminAuthStatus();
    const session = verifySessionFromHeader(req.header('authorization'));
    res.json({
      ...status,
      authenticated: Boolean(session),
      username: session?.username ?? null,
    });
  });

  app.post('/api/admin/setup', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const result = claimInitialAdmin(username, password);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.status(201).json(result.session);
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    const rate = checkLoginRateLimit(ip);
    if (!rate.allowed) {
      res.status(429).json({
        error: `Too many failed attempts. Please wait ${rate.retryAfterSec}s before trying again.`,
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const username = typeof body.username === 'string' ? body.username : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const result = authenticateAdmin(username, password);

    if (!result.ok) {
      if (result.status === 401) {
        recordFailedLogin(ip);
      }
      res.status(result.status).json({ error: result.error });
      return;
    }

    clearFailedLogins(ip);
    res.json(result.session);
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    revokeSessionFromHeader(req.header('authorization'));
    res.json({ ok: true });
  });

  // --- Protected Artwork Image Uploads ---
  function matchesImageSignature(buffer: Buffer, ext: string): boolean {
    if (ext === 'png') {
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    }
    if (ext === 'jpg') {
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );
    }
    if (ext === 'gif') {
      const hdr = buffer.subarray(0, 6).toString('ascii');
      return hdr === 'GIF87a' || hdr === 'GIF89a';
    }
    if (ext === 'webp') {
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    if (ext === 'avif') {
      if (buffer.length < 16) return false;
      const box = buffer.subarray(4, 8).toString('ascii');
      const brands = buffer.subarray(8, Math.min(buffer.length, 32)).toString('ascii');
      return box === 'ftyp' && (brands.includes('avif') || brands.includes('avis') || brands.includes('mif1'));
    }
    return false;
  }

  app.get('/api/uploads', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    res.json({ files: listUploadedArtworkUrls() });
  });

  app.post('/api/uploads', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const dataUrl = typeof body.dataUrl === 'string' ? body.dataUrl.trim() : '';
    const rawName = cleanText(body.filename, 80);

    const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Invalid image payload. Expected a valid image file.' });
      return;
    }

    const mime = match[1].toLowerCase();
    const ext = ALLOWED_IMAGE_MIME[mime];
    if (!ext) {
      res.status(400).json({ error: 'Supported image formats: AVIF, WebP, PNG, JPEG, or GIF.' });
      return;
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'Uploaded image must be between 1 byte and 5 MB.' });
      return;
    }
    if (!matchesImageSignature(buffer, ext)) {
      res.status(400).json({ error: 'Uploaded file contents do not match the declared image format.' });
      return;
    }

    const baseSlug = slugifyId(rawName.replace(/\.[^.]+$/, '')) || 'artwork';
    const hash = crypto.randomBytes(5).toString('hex');
    const safeFilename = `${baseSlug}-${hash}.${ext}`;
    const resolvedUploadsDir = path.resolve(UPLOADS_DIR);
    const destPath = path.resolve(resolvedUploadsDir, safeFilename);
    if (!destPath.startsWith(resolvedUploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload destination.' });
      return;
    }

    fs.mkdirSync(resolvedUploadsDir, { recursive: true });
    fs.writeFileSync(destPath, buffer);

    res.status(201).json({
      url: `/uploads/${safeFilename}`,
      filename: safeFilename,
      sizeBytes: buffer.length,
    });
  });

  app.delete('/api/uploads/:filename', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const rawFilename = String(req.params.filename || '').trim();
    if (!/^[a-z0-9._-]+\.(avif|webp|png|jpg|jpeg|gif)$/i.test(rawFilename) || rawFilename.includes('..')) {
      res.status(400).json({ error: 'Invalid filename.' });
      return;
    }
    const resolvedUploadsDir = path.resolve(UPLOADS_DIR);
    const targetPath = path.resolve(resolvedUploadsDir, rawFilename);
    if (!targetPath.startsWith(resolvedUploadsDir + path.sep)) {
      res.status(400).json({ error: 'Invalid file path.' });
      return;
    }
    if (!fs.existsSync(targetPath)) {
      res.status(404).json({ error: 'Uploaded file not found.' });
      return;
    }
    fs.unlinkSync(targetPath);
    res.json({ deleted: `/uploads/${rawFilename}`, files: listUploadedArtworkUrls() });
  });

  // --- Protected Admin Plate CRUD Endpoints ---
  app.post('/api/plates', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const validation = validatePlatePayload((req.body ?? {}) as Record<string, unknown>);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const id = `plate-${crypto.randomBytes(6).toString('hex')}`;
    try {
      const plate = createPlateRecord(id, validation.data);
      res.status(201).json({
        plate,
        clusters: listClusters(),
        summary: getArchiveSummaryFromDb(),
      });
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('UNIQUE')
          ? 'An artwork with this catalog code already exists.'
          : 'Unable to create artwork entry.';
      res.status(409).json({ error: msg });
    }
  });

  app.put('/api/plates/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const validation = validatePlatePayload((req.body ?? {}) as Record<string, unknown>);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      const updated = updatePlateRecord(id, validation.data);
      if (!updated) {
        res.status(404).json({ error: 'Artwork entry not found.' });
        return;
      }
      res.json({
        plate: updated,
        clusters: listClusters(),
        summary: getArchiveSummaryFromDb(),
      });
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('UNIQUE')
          ? 'Another artwork already uses that catalog code.'
          : 'Unable to update artwork entry.';
      res.status(409).json({ error: msg });
    }
  });

  app.delete('/api/plates/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const deleted = deletePlateRecord(id);
    if (!deleted) {
      res.status(404).json({ error: 'Artwork entry not found.' });
      return;
    }
    res.json({
      deletedId: id,
      clusters: listClusters(),
      summary: getArchiveSummaryFromDb(),
    });
  });

  // --- Protected Admin Cluster CRUD Endpoints ---
  app.post('/api/clusters', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const validation = validateClusterPayload(body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const baseId = slugifyId(validation.data.archiveLabel) || 'cluster';
    const id = getClusterById(baseId)
      ? `${baseId}-${crypto.randomBytes(2).toString('hex')}`
      : baseId;

    const cluster = createClusterRecord({
      id,
      ...validation.data,
    });

    res.status(201).json({
      cluster,
      clusters: listClusters(),
      summary: getArchiveSummaryFromDb(),
    });
  });

  app.put('/api/clusters/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const validation = validateClusterPayload((req.body ?? {}) as Record<string, unknown>);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const updated = updateClusterRecord(id, validation.data);
    if (!updated) {
      res.status(404).json({ error: 'Artwork cluster not found.' });
      return;
    }
    res.json({
      cluster: updated,
      clusters: listClusters(),
      summary: getArchiveSummaryFromDb(),
    });
  });

  app.delete('/api/clusters/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const id = String(req.params.id);
    const all = listClusters();
    if (all.length <= 1) {
      res.status(400).json({ error: 'Cannot delete the last remaining cluster in the archive.' });
      return;
    }
    const deleted = deleteClusterRecord(id);
    if (!deleted) {
      res.status(404).json({ error: 'Artwork cluster not found.' });
      return;
    }
    res.json({
      deletedId: id,
      clusters: listClusters(),
      plates: listPlates(),
      summary: getArchiveSummaryFromDb(),
    });
  });

  // --- Protected Archive Settings & Portable Collection Switcher ---
  app.put('/api/settings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const validation = validateProfilePayload((req.body ?? {}) as Record<string, unknown>);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }
    const profile = updateArchiveProfile(validation.data);
    res.json({
      profile,
      summary: getArchiveSummaryFromDb(),
    });
  });

  app.post('/api/archive/import', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const mode = cleanText(body.mode, 30);

    if (mode === 'reset-showcase') {
      replaceArchiveCollection(DEFAULT_ARCHIVE_PROFILE, STRAIN_CLUSTERS, ARCHIVE_PLATES);
      res.json({
        clusters: listClusters(),
        plates: listPlates(),
        summary: getArchiveSummaryFromDb(),
        profile: getArchiveProfile(),
      });
      return;
    }

    if (mode === 'blank-starter') {
      const currentYear = new Date().getFullYear();
      const blankTitle = cleanText(body.siteTitle, 80) || 'MY ARTWORK ARCHIVE';
      const blankCurator = cleanText(body.curatorName, 120) || 'Curator';
      const blankProfile: ArchiveProfile = {
        siteTitle: blankTitle,
        subtitleEn: 'Curated 3D artwork constellation',
        subtitleId: 'Konstelasi arsip karya seni 3D terkurasi',
        curatorName: blankCurator,
        sourceCreditEn: `Curated by ${blankCurator}`,
        sourceCreditId: `Dikurasi oleh ${blankCurator}`,
        aboutLeadEn: `${blankTitle} maps recurring visual motifs, mediums, and thematic bodies of work in an interactive 3D space.`,
        aboutLeadId: `${blankTitle} memetakan motif visual berulang, medium, dan gugus karya tematik dalam ruang 3D interaktif.`,
        aboutBodyEn:
          'Add new clusters, upload your own scans or photographs, and organize works across archival classification, visual similarity, and chronology.',
        aboutBodyId:
          'Tambahkan klaster baru, unggah pindaian atau foto karya Anda sendiri, dan tata karya berdasarkan klasifikasi kuratorial, kemiripan visual, serta kronologi.',
        spanStart: currentYear - 10,
        spanEnd: currentYear,
        defaultYear: currentYear,
        milestones: [
          {
            year: currentYear - 10,
            label: 'Early Works',
            labelId: 'Karya Awal',
            context: 'Foundational studies and initial series.',
          },
          {
            year: currentYear - 5,
            label: 'Core Series',
            labelId: 'Seri Inti',
            context: 'Mid-period thematic development.',
          },
          {
            year: currentYear,
            label: 'Recent Works',
            labelId: 'Karya Mutakhir',
            context: 'Latest exhibitions and studio editions.',
          },
        ],
      };

      const starterClusters: StrainCluster[] = [
        {
          id: 'series-01',
          index: 1,
          archiveLabel: 'SERIES 01 · PAINTINGS & PRINTS',
          archiveTitle: 'Primary Curatorial Series',
          machineLabel: 'pigment & surface',
          sheetCount: 1,
          datedCount: 1,
          undatedCount: 0,
          peakYear: currentYear,
          originCity: 'Studio',
          summary: 'Starter cluster for your custom artwork collection. Edit or add more clusters anytime in Admin.',
          taxonomyDivergence:
            'Use this note to compare how curators contextualize a series versus how visual algorithms categorize surface patterns.',
          radius: 1.6,
          positions: {
            archive: [0, 0, 0],
            machine: [0, 0, 0],
            timeline: [0, 0, 0],
          },
          persistenceCurve: {
            [currentYear - 10]: 0.45,
            [currentYear - 5]: 0.75,
            [currentYear]: 1.0,
          },
          connections: [],
          atlasTileRange: [0, 7],
        },
      ];

      const starterPlates: ArchivePlate[] = [
        {
          id: 'plate-starter-01',
          clusterId: 'series-01',
          catalogCode: 'ART-001',
          title: 'Untitled Study I (Starter Entry)',
          sloganId: 'Karya pembuka — unggah gambar Anda di Admin',
          sloganEn: 'Opening work — upload your own artwork image in Admin',
          year: currentYear,
          dated: true,
          city: 'Studio',
          collective: blankCurator,
          medium: 'Mixed media on paper',
          dimensions: '50 × 70 cm',
          repository: blankTitle,
          description:
            'Starter artwork entry. Open Admin → Artworks to upload your image, edit metadata, or create additional series.',
          proceduralMotif: 'banner',
          accentInk: 'crimson',
        },
      ];

      replaceArchiveCollection(blankProfile, starterClusters, starterPlates);
      res.json({
        clusters: listClusters(),
        plates: listPlates(),
        summary: getArchiveSummaryFromDb(),
        profile: getArchiveProfile(),
      });
      return;
    }

    // Custom JSON Archive Import
    const profileCheck = validateProfilePayload((body.profile ?? {}) as Record<string, unknown>);
    if (!profileCheck.ok) {
      res.status(400).json({ error: `Invalid profile: ${profileCheck.error}` });
      return;
    }

    if (!Array.isArray(body.clusters) || body.clusters.length === 0 || body.clusters.length > 60) {
      res.status(400).json({ error: 'Imported JSON must include between 1 and 60 clusters.' });
      return;
    }
    if (!Array.isArray(body.plates) || body.plates.length > 1000) {
      res.status(400).json({ error: 'Imported JSON must include a plates array (max 1000 works).' });
      return;
    }

    const sanitizeVec3 = (raw: unknown, fallback: [number, number, number]): [number, number, number] => {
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
        out[profileCheck.data.spanStart] = 0.5;
        out[peakYear] = 1.0;
        out[profileCheck.data.spanEnd] = 0.8;
      }
      return out;
    };

    const parsedClusters: StrainCluster[] = [];
    const clusterIds = new Set<string>();
    for (let i = 0; i < body.clusters.length; i++) {
      const rawC = body.clusters[i] as Record<string, unknown>;
      const id = slugifyId(cleanText(rawC.id || rawC.archiveLabel, 48)) || `cluster-${i + 1}`;
      if (clusterIds.has(id)) continue;
      clusterIds.add(id);
      const peakYear = Number.isInteger(Number(rawC.peakYear))
        ? Math.max(1000, Math.min(2100, Number(rawC.peakYear)))
        : profileCheck.data.defaultYear;
      const rawPos = rawC.positions && typeof rawC.positions === 'object'
        ? (rawC.positions as Record<string, unknown>)
        : {};
      parsedClusters.push({
        id,
        index: parsedClusters.length + 1,
        archiveLabel: cleanText(rawC.archiveLabel, 60).toUpperCase() || `SERIES ${i + 1}`,
        archiveTitle: cleanText(rawC.archiveTitle, 140) || `Series ${i + 1}`,
        machineLabel: cleanText(rawC.machineLabel, 60).toLowerCase() || 'visual motif',
        sheetCount: Math.max(0, Math.min(1000000, Math.round(Number(rawC.sheetCount) || 0))),
        datedCount: Math.max(0, Math.min(1000000, Math.round(Number(rawC.datedCount) || 0))),
        undatedCount: Math.max(0, Math.min(1000000, Math.round(Number(rawC.undatedCount) || 0))),
        peakYear,
        originCity: cleanText(rawC.originCity, 100) || 'Studio',
        summary: cleanText(rawC.summary, 1000) || 'Curated artwork cluster.',
        taxonomyDivergence:
          cleanText(rawC.taxonomyDivergence, 1200) ||
          'Curatorial interpretation compared with visual embedding tags.',
        radius: Math.max(1.0, Math.min(2.4, Number(rawC.radius) || 1.5)),
        positions: {
          archive: sanitizeVec3(rawPos.archive, [Math.cos(i) * 3, ((i % 3) - 1) * 1.5, Math.sin(i) * 2.5]),
          machine: sanitizeVec3(rawPos.machine, [Math.sin(i) * 3, ((i % 3) - 1) * 1.5, Math.cos(i) * 2.5]),
          timeline: sanitizeVec3(rawPos.timeline, [i * 1.5 - 4, 0, Math.sin(i) * 1.5]),
        },
        persistenceCurve: sanitizeCurve(rawC.persistenceCurve, peakYear),
        connections: Array.isArray(rawC.connections)
          ? rawC.connections.filter((x): x is string => typeof x === 'string')
          : [],
        atlasTileRange:
          Array.isArray(rawC.atlasTileRange) && rawC.atlasTileRange.length === 2
            ? [
                Math.max(0, Math.min(63, Math.round(Number(rawC.atlasTileRange[0]) || 0))),
                Math.max(0, Math.min(63, Math.round(Number(rawC.atlasTileRange[1]) || 7))),
              ]
            : [(i * 5) % 56, ((i * 5) % 56) + 7],
      });
    }

    for (const c of parsedClusters) {
      c.connections = c.connections.filter((cid) => cid !== c.id && clusterIds.has(cid));
    }

    const parsedPlates: ArchivePlate[] = [];
    const seenCodes = new Set<string>();
    for (let i = 0; i < body.plates.length; i++) {
      const rawP = body.plates[i] as Record<string, unknown>;
      const targetCluster = clusterIds.has(String(rawP.clusterId))
        ? String(rawP.clusterId)
        : parsedClusters[0].id;
      let code = cleanText(rawP.catalogCode, 40).toUpperCase() || `ART-${String(i + 1).padStart(3, '0')}`;
      if (seenCodes.has(code)) code = `${code}-${i + 1}`;
      seenCodes.add(code);

      const imgRes = validateSafeImagePath(rawP.imagePath);
      const sourceUrlRes = validateSafeExternalUrl(rawP.sourceUrl, 'Origin URL');
      const rightsRes = validateSafeExternalUrl(rawP.rightsUri, 'Rights URI');
      const repoText = cleanText(rawP.repository, 180) || profileCheck.data.siteTitle;
      const motif = ALLOWED_MOTIFS.has(String(rawP.proceduralMotif))
        ? (String(rawP.proceduralMotif) as ProceduralMotif)
        : 'banner';
      const ink = ALLOWED_INKS.has(String(rawP.accentInk))
        ? (String(rawP.accentInk) as ArchivePlate['accentInk'])
        : 'crimson';
      const parsedYear =
        rawP.year !== undefined &&
        rawP.year !== null &&
        rawP.year !== '' &&
        Number.isInteger(Number(rawP.year))
          ? Math.max(1000, Math.min(2100, Number(rawP.year)))
          : null;
      const parsedMonth =
        rawP.month !== undefined &&
        rawP.month !== null &&
        rawP.month !== '' &&
        Number.isInteger(Number(rawP.month))
          ? Math.max(1, Math.min(12, Number(rawP.month)))
          : null;

      parsedPlates.push({
        id: cleanText(rawP.id, 60) || `plate-${crypto.randomBytes(4).toString('hex')}`,
        clusterId: targetCluster,
        catalogCode: code,
        title: cleanText(rawP.title, 180) || `Artwork ${i + 1}`,
        sloganId: cleanText(rawP.sloganId, 280) || cleanText(rawP.title, 180) || `Artwork ${i + 1}`,
        sloganEn: cleanText(rawP.sloganEn, 280) || cleanText(rawP.title, 180) || `Artwork ${i + 1}`,
        year: parsedYear,
        month: parsedMonth,
        dated: typeof rawP.dated === 'boolean' ? rawP.dated : parsedYear !== null || parsedMonth !== null,
        city: cleanText(rawP.city, 120) || 'Studio',
        collective: cleanText(rawP.collective, 140) || profileCheck.data.curatorName,
        medium: cleanText(rawP.medium, 180) || 'Mixed media',
        dimensions: cleanText(rawP.dimensions, 80) || '50 × 70 cm',
        repository: repoText,
        rightsUri: rightsRes.ok && rightsRes.value ? rightsRes.value : inferDefaultRightsUri(repoText),
        sourceUrl: sourceUrlRes.ok ? sourceUrlRes.value : undefined,
        description: cleanText(rawP.description, 2000) || 'Cataloged artwork entry.',
        imagePath: imgRes.ok ? imgRes.value : undefined,
        proceduralMotif: motif,
        accentInk: ink,
      });
    }

    replaceArchiveCollection(profileCheck.data, parsedClusters, parsedPlates);
    res.json({
      clusters: listClusters(),
      plates: listPlates(),
      summary: getArchiveSummaryFromDb(),
      profile: getArchiveProfile(),
    });
  });

  // --- OKF v0.3 Open Knowledge Format Bundle Export & Authenticated Import ---
  app.get('/api/archive/export-okf', async (_req: Request, res: Response) => {
    try {
      const profile = getArchiveProfile();
      const clusters = listClusters();
      const plates = listPlates();
      const zipBuffer = await exportOkfZipBuffer(profile, clusters, plates, {
        uploadsDir: UPLOADS_DIR,
      });
      const slug = slugifyId(profile.siteTitle) || 'spora-archive';
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${slug}-okf-v0.3.zip"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipBuffer);
    } catch {
      res.status(500).json({ error: 'Failed to generate OKF v0.3 archive bundle.' });
    }
  });

  app.post('/api/archive/import-okf', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    try {
      let okfFiles: Array<{ path: string; content: string }>;
      let okfAssets: OkfExtractedAsset[] = [];

      if (typeof body.zipDataUrl === 'string' || typeof body.zipBase64 === 'string') {
        let base64Str = typeof body.zipBase64 === 'string' ? body.zipBase64.trim() : '';
        if (typeof body.zipDataUrl === 'string') {
          const m = /^data:[^;]+;base64,([A-Za-z0-9+/=]+)$/.exec(body.zipDataUrl.trim());
          if (!m) {
            res.status(400).json({ error: 'Invalid OKF ZIP data payload.' });
            return;
          }
          base64Str = m[1];
        }
        const zipBuffer = Buffer.from(base64Str, 'base64');
        const unpacked = await unpackOkfZipSafely(zipBuffer);
        okfFiles = unpacked.files;
        okfAssets = unpacked.assets;
      } else if (Array.isArray(body.files)) {
        if (body.files.length === 0 || body.files.length > 1500) {
          res.status(400).json({ error: 'OKF files array must contain between 1 and 1,500 entries.' });
          return;
        }
        okfFiles = body.files.filter(
          (f): f is { path: string; content: string } =>
            Boolean(f && typeof f === 'object' && typeof (f as { path?: unknown }).path === 'string' && typeof (f as { content?: unknown }).content === 'string')
        );
      } else {
        res.status(400).json({
          error: 'Expected an OKF v0.3 .zip archive or Markdown bundle files.',
        });
        return;
      }

      const parsed = parseOkfFilesToArchive(
        okfFiles,
        {
          validateProfilePayload,
          validateSafeImagePath,
          uploadsDir: UPLOADS_DIR,
        },
        okfAssets
      );

      replaceArchiveCollection(parsed.profile, parsed.clusters, parsed.plates);
      res.json({
        clusters: listClusters(),
        plates: listPlates(),
        summary: getArchiveSummaryFromDb(),
        profile: getArchiveProfile(),
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Invalid OKF v0.3 archive bundle.';
      res.status(400).json({ error: message });
    }
  });

  // Unknown API route 404 JSON guard
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const httpServer = http.createServer(app);
  let viteServer: { middlewares: express.RequestHandler; close: () => Promise<void> } | null = null;

  // Vite dev middleware or production static serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const viteReady = import('vite').then(({ createServer: createViteServer }) =>
      createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: !disableHmr,
          ws: disableHmr ? false : { server: httpServer },
          watch: disableHmr ? null : {},
        },
        appType: 'spa',
      })
    );

    viteReady
      .then((vite) => {
        viteServer = vite;
      })
      .catch((err) => {
        console.error('Failed to initialize Vite dev middleware:', err);
        process.exit(1);
      });

    app.use((req, res, next) => {
      if (viteServer) {
        viteServer.middlewares(req, res, next);
        return;
      }
      viteReady.then(
        (vite) => vite.middlewares(req, res, next),
        (err) => next(err)
      );
    });
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const getCliFlag = (flag: string): string | undefined => {
    const idx = process.argv.indexOf(flag);
    if (idx !== -1 && idx + 1 < process.argv.length) {
      return process.argv[idx + 1];
    }
    const prefix = `${flag}=`;
    const eqArg = process.argv.find((arg) => arg.startsWith(prefix));
    return eqArg ? eqArg.slice(prefix.length) : undefined;
  };

  const cliPort = Number(getCliFlag('--port'));
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;
  const port =
    Number.isInteger(cliPort) && cliPort > 0
      ? cliPort
      : Number.isInteger(envPort) && envPort > 0 && envPort !== nginxPort
        ? envPort
        : defaultAppPort;
  const host = getCliFlag('--host') || '0.0.0.0';

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, host, () => {
      httpServer.off('error', reject);
      console.log(`SPORA Archive server listening on http://${host}:${port}`);
      resolve();
    });
  });

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      await viteServer?.close();
    } catch {
      // Ignore Vite close errors during shutdown
    }
    httpServer.closeAllConnections?.();
    httpServer.close(() => {
      closeDb();
      process.exit(0);
    });
    setTimeout(() => {
      closeDb();
      process.exit(0);
    }, 1000).unref();
  };

  process.once('SIGTERM', () => {
    void shutdown();
  });
  process.once('SIGINT', () => {
    void shutdown();
  });
}

createServer().catch((err) => {
  console.error('Failed to start SPORA Archive server:', err);
  closeDb();
  process.exit(1);
});
