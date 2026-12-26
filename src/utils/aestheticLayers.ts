import * as THREE from 'three';
import {
  ARCHIVE_PLATES,
  ArchivePlate,
  STRAIN_CLUSTERS,
  StrainCluster,
  getClusterPersistenceAtYear,
} from '../data/reformasiArchive';
import { getLocalizedPlate } from '../i18n/plateLocalization';
import { getLocalizedClusterField, type Locale } from '../i18n/translations';

const DEFAULT_CLUSTER_MAP = new Map(STRAIN_CLUSTERS.map((c) => [c.id, c]));
const DEFAULT_PLATE_MAP = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

export interface AestheticFrame {
  elapsed: number;
  delta: number;
  motionFactor: number;
  activeYear: number;
  selectedId: string | null;
  hoveredId: string | null;
  reducedMotion: boolean;
  cameraQuaternion: THREE.Quaternion;
  /** Live world positions of the cluster rigs, aligned with the clusters array. */
  positions: THREE.Vector3[];
}

export interface SloganWallLayerHandle {
  group: THREE.Group;
  pickables: THREE.Object3D[];
  update: (frame: AestheticFrame, presence: number) => void;
  dispose: () => void;
}

export interface ConstellationLayerHandle {
  group: THREE.Group;
  update: (frame: AestheticFrame, presence: number) => void;
  dispose: () => void;
}

const _q = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _quadMid = new THREE.Vector3();
const _quadA = new THREE.Vector3();
const _quadB = new THREE.Vector3();

function makeRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Soft radial glow sprite texture shared by filament beacons and constellation auras. */
export function createRadialGlowTexture(size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.22, 'rgba(255, 255, 255, 0.62)');
    g.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/* ------------------------------------------------------------------ *
 * 1. Typographic Broadside Wall — salvaged slogan sheets per series
 * ------------------------------------------------------------------ */

const SHEET_CANVAS_W = 288;
const SHEET_CANVAS_H = 400;
const SHEET_BODY_TOP = 66;
const SHEET_BODY_BOTTOM = SHEET_CANVAS_H - 34;
const SHEET_WORLD_W = 0.64;
const SHEET_WORLD_H = (SHEET_WORLD_W * SHEET_CANVAS_H) / SHEET_CANVAS_W;
const SHEET_SPACING_X = 0.72;
const SHEET_SPACING_Y = 0.96;
const SHEET_COLUMNS = 3;
const SLOGANS_PER_SHEET = 5;
const MAX_SHEETS_PER_CLUSTER = 12;
const THUMB_CACHE_W = 96;
const THUMB_CACHE_H = 120;

const artworkThumbs = new Map<string, HTMLCanvasElement | null>();
const artworkThumbPromises = new Map<string, Promise<HTMLCanvasElement | null>>();

/**
 * Maps a raycast UV.y on a broadside plane to the slogan row hit.
 * Returns null for header/footer margins (cluster-level selection fallback).
 */
export function getSloganSlotFromUv(uvY: number, slotCount: number): number | null {
  if (slotCount <= 0) return null;
  const canvasY = (1 - uvY) * SHEET_CANVAS_H;
  if (canvasY < SHEET_BODY_TOP || canvasY > SHEET_BODY_BOTTOM) return null;
  const slotH = (SHEET_BODY_BOTTOM - SHEET_BODY_TOP) / slotCount;
  const idx = Math.floor((canvasY - SHEET_BODY_TOP) / slotH);
  return Math.max(0, Math.min(slotCount - 1, idx));
}

const ACCENT_BY_INK: Record<string, string> = {
  crimson: '#b91c1c',
  vermilion: '#c2410c',
  ochre: '#a16207',
  charcoal: '#2f2c26',
};

interface SloganSheetItem {
  plateId: string;
  imagePath: string | null;
  monogram: string;
  accent: string;
  slogan: string;
  meta: string;
}

function createArtworkThumb(img: HTMLImageElement): HTMLCanvasElement | null {
  const nw = img.naturalWidth || img.width;
  const nh = img.naturalHeight || img.height;
  if (!nw || !nh) return null;
  const canvas = document.createElement('canvas');
  canvas.width = THUMB_CACHE_W;
  canvas.height = THUMB_CACHE_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#d9d1bc';
  ctx.fillRect(0, 0, THUMB_CACHE_W, THUMB_CACHE_H);
  const targetRatio = THUMB_CACHE_W / THUMB_CACHE_H;
  const srcRatio = nw / nh;
  let sx = 0;
  let sy = 0;
  let sw = nw;
  let sh = nh;
  if (srcRatio > targetRatio) {
    sw = nh * targetRatio;
    sx = (nw - sw) / 2;
  } else {
    sh = nw / targetRatio;
    sy = (nh - sh) * 0.42;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, THUMB_CACHE_W, THUMB_CACHE_H);
  return canvas;
}

/** Returns a cached 4:5 mini-poster thumb canvas, or null if unavailable yet. */
export function getArtworkThumb(src?: string | null): HTMLCanvasElement | null {
  const key = src?.trim();
  if (!key) return null;
  return artworkThumbs.get(key) ?? null;
}

/**
 * Loads an artwork image once and caches a downscaled 4:5 thumbnail canvas
 * (release the full-size HTMLImageElement immediately to keep memory low).
 */
export function requestArtworkThumb(src?: string | null): Promise<HTMLCanvasElement | null> {
  const key = src?.trim();
  if (!key) return Promise.resolve(null);
  if (artworkThumbs.has(key)) return Promise.resolve(artworkThumbs.get(key) ?? null);
  const inflight = artworkThumbPromises.get(key);
  if (inflight) return inflight;
  const promise = new Promise<HTMLCanvasElement | null>((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      let thumb: HTMLCanvasElement | null = null;
      try {
        thumb = createArtworkThumb(img);
      } catch {
        thumb = null;
      }
      artworkThumbs.set(key, thumb);
      artworkThumbPromises.delete(key);
      resolve(thumb);
    };
    img.onerror = () => {
      artworkThumbs.set(key, null);
      artworkThumbPromises.delete(key);
      resolve(null);
    };
    img.src = key;
  });
  artworkThumbPromises.set(key, promise);
  return promise;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): { lines: string[]; truncated: boolean } {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  let i = 0;
  while (i < words.length) {
    const word = words[i];
    const candidate = line ? `${line} ${word}` : word;
    if (line === '' || ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
      i += 1;
    } else {
      lines.push(line);
      line = '';
      if (lines.length === maxLines) break;
    }
  }
  if (lines.length < maxLines && line) {
    lines.push(line);
    line = '';
  }
  const truncated = i < words.length || line !== '';
  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return { lines, truncated };
}

function drawSloganSheet(
  canvas: HTMLCanvasElement,
  clusterLabel: string,
  seriesTag: string,
  items: SloganSheetItem[],
  accent: string,
  footerLeft: string,
  footerRight: string
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Salvaged newsprint stock
  ctx.fillStyle = '#e8e1cf';
  ctx.fillRect(0, 0, w, h);

  // Paper fibers (deterministic speckle)
  const fiberRand = makeRand(9871 + clusterLabel.length * 131);
  for (let i = 0; i < 170; i++) {
    ctx.fillStyle =
      fiberRand() > 0.5 ? 'rgba(118, 102, 72, 0.085)' : 'rgba(255, 250, 236, 0.16)';
    ctx.fillRect(fiberRand() * w, fiberRand() * h, 1 + fiberRand() * 2, 1 + fiberRand() * 1.3);
  }

  // Edge
  ctx.strokeStyle = 'rgba(38, 32, 22, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);

  const padX = 20;
  const contentW = w - padX * 2;
  const ink = '#15140f';
  const muted = '#6a604c';

  // Accent bar + series tag
  ctx.fillStyle = accent;
  ctx.fillRect(padX, 17, 26, 5);
  ctx.fillStyle = muted;
  ctx.font = '500 8px "IBM Plex Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(seriesTag.toUpperCase(), w - padX, 23);
  ctx.textAlign = 'left';

  // Masthead
  const masthead = clusterLabel.toUpperCase();
  let mastheadSize = 25;
  ctx.font = `700 ${mastheadSize}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  while (mastheadSize > 12 && ctx.measureText(masthead).width > contentW) {
    mastheadSize -= 1;
    ctx.font = `700 ${mastheadSize}px "Barlow Condensed", "Arial Narrow", sans-serif`;
  }
  ctx.fillStyle = ink;
  ctx.fillText(masthead, padX, 48);
  ctx.fillStyle = 'rgba(21, 20, 15, 0.82)';
  ctx.fillRect(padX, 57, contentW, 2);

  // Body slots
  const bodyTop = SHEET_BODY_TOP;
  const bodyBottom = SHEET_BODY_BOTTOM;
  const bodyH = bodyBottom - bodyTop;
  const count = Math.max(1, items.length);
  const slotH = bodyH / count;

  const thumbW = 44;
  const thumbH = 55;
  items.forEach((item, idx) => {
    const y0 = bodyTop + idx * slotH;
    const thumbX = padX;
    const thumbY = y0 + Math.max(1.5, (slotH - thumbH) / 2);
    const thumb = getArtworkThumb(item.imagePath);

    // Artwork contact print
    ctx.save();
    if (thumb) {
      ctx.drawImage(thumb, thumbX, thumbY, thumbW, thumbH);
    } else {
      // Pending / missing image: plate accent placeholder with catalog monogram
      ctx.fillStyle = '#211e17';
      ctx.fillRect(thumbX, thumbY, thumbW, thumbH);
      ctx.fillStyle = item.accent;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(thumbX, thumbY + thumbH * 0.62);
      ctx.lineTo(thumbX + thumbW, thumbY + thumbH * 0.22);
      ctx.lineTo(thumbX + thumbW, thumbY + thumbH * 0.56);
      ctx.lineTo(thumbX, thumbY + thumbH * 0.94);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#e8e1cf';
      ctx.font = '700 12px "Barlow Condensed", "Arial Narrow", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.monogram, thumbX + thumbW / 2, thumbY + thumbH * 0.66);
    }
    ctx.strokeStyle = 'rgba(21, 20, 15, 0.88)';
    ctx.lineWidth = 1;
    ctx.strokeRect(thumbX + 0.5, thumbY + 0.5, thumbW - 1, thumbH - 1);
    ctx.restore();

    // Slot index tag pinned to the contact print
    const tagW = 13;
    const tagH = 10;
    ctx.fillStyle = item.accent;
    ctx.fillRect(thumbX, thumbY + thumbH - tagH, tagW, tagH);
    ctx.fillStyle = '#f4efe4';
    ctx.font = '600 7px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(String(idx + 1).padStart(2, '0'), thumbX + tagW / 2, thumbY + thumbH - 2.6);
    ctx.textAlign = 'left';

    // Fit slogan text to 2 lines in the column beside the artwork
    const textX = thumbX + thumbW + 9;
    const textW = w - padX - textX;
    let fontSize = Math.min(19, slotH * 0.36);
    let lines: string[] = [item.slogan];
    const maxTextH = slotH - 18;
    for (;;) {
      ctx.font = `700 ${fontSize.toFixed(1)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
      const wrapped = wrapTextLines(ctx, item.slogan, textW, 2);
      lines = wrapped.lines;
      const needH = lines.length * fontSize * 1.02;
      if (needH <= maxTextH || fontSize <= 9.5) break;
      fontSize -= 0.5;
    }
    const lineH = fontSize * 1.02;
    const blockH = lines.length * lineH + 11;
    const blockTop = y0 + Math.max(3, (slotH - blockH) / 2);
    ctx.fillStyle = ink;
    ctx.font = `700 ${fontSize.toFixed(1)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    lines.forEach((line, li) => {
      ctx.fillText(line, textX, blockTop + fontSize * 0.82 + li * lineH);
    });

    // Metadata line
    ctx.fillStyle = muted;
    ctx.font = '500 6.8px "IBM Plex Mono", monospace';
    ctx.fillText(
      item.meta.toUpperCase(),
      textX,
      blockTop + lines.length * lineH + 9.5
    );

    // Hairline separator
    if (idx < items.length - 1) {
      ctx.fillStyle = 'rgba(21, 20, 15, 0.14)';
      ctx.fillRect(padX, y0 + slotH - 1, contentW, 1);
    }
  });

  // Footer
  ctx.fillStyle = 'rgba(21, 20, 15, 0.82)';
  ctx.fillRect(padX, h - 28, contentW, 1.5);
  ctx.fillStyle = muted;
  ctx.font = '500 7.5px "IBM Plex Mono", monospace';
  ctx.fillText(footerLeft.toUpperCase(), padX, h - 13);
  ctx.textAlign = 'right';
  ctx.fillText(footerRight.toUpperCase(), w - padX, h - 13);
  ctx.textAlign = 'left';
}

interface SloganSheetEntry {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  clusterId: string;
  clusterIndex: number;
  baseY: number;
  phase: number;
  years: (number | null)[];
}

interface SloganWallEntry {
  cluster: StrainCluster;
  clusterIndex: number;
  group: THREE.Group;
  sheets: SloganSheetEntry[];
}

export function createSloganWallLayer(
  clusters: StrainCluster[],
  plates: ArchivePlate[],
  locale: Locale,
  maxAnisotropy = 4
): SloganWallLayerHandle {
  const group = new THREE.Group();
  group.name = 'spora-slogan-wall';
  group.visible = false;
  let isDisposed = false;

  const geometry = new THREE.PlaneGeometry(SHEET_WORLD_W, SHEET_WORLD_H);
  const walls: SloganWallEntry[] = [];
  const pickables: THREE.Object3D[] = [];
  const textures: THREE.CanvasTexture[] = [];
  const materials: THREE.MeshBasicMaterial[] = [];
  const undatedLabel = locale === 'id' ? 'tt' : 'n.d.';
  const peakLabel = locale === 'id' ? 'puncak' : 'peak';
  const worksLabel = locale === 'id' ? 'karya' : 'works';

  clusters.forEach((cluster, clusterIndex) => {
    const clusterPlates = plates.filter((p) => p.clusterId === cluster.id);
    if (clusterPlates.length === 0) return;

    const sorted = clusterPlates.toSorted((a, b) => {
      const ay = a.year ?? 9999;
      const by = b.year ?? 9999;
      if (ay !== by) return ay - by;
      return (a.month ?? 0) - (b.month ?? 0);
    });

    const chunks: ArchivePlate[][] = [];
    for (let i = 0; i < sorted.length; i += SLOGANS_PER_SHEET) {
      chunks.push(sorted.slice(i, i + SLOGANS_PER_SHEET));
    }
    const sheetChunks = chunks.slice(0, MAX_SHEETS_PER_CLUSTER);
    const sheetCount = sheetChunks.length;
    const cols = Math.min(SHEET_COLUMNS, sheetCount);
    const rows = Math.ceil(sheetCount / cols);

    const defaultCluster = DEFAULT_CLUSTER_MAP.get(cluster.id);
    const locCluster = getLocalizedClusterField(cluster, defaultCluster, locale);
    const wallGroup = new THREE.Group();
    const wallSheets: SloganSheetEntry[] = [];
    const rand = makeRand(cluster.index * 7919 + 13);
    const accent = ACCENT_BY_INK[clusterPlates[0]?.accentInk ?? 'charcoal'] ?? '#2f2c26';
    const footerLeft = `${cluster.sheetCount} ${worksLabel} · ${peakLabel} ${cluster.peakYear}`;

    sheetChunks.forEach((chunk, sIdx) => {
      const canvas = document.createElement('canvas');
      canvas.width = SHEET_CANVAS_W;
      canvas.height = SHEET_CANVAS_H;
      const items: SloganSheetItem[] = chunk.map((plate) => {
        const loc = getLocalizedPlate(plate, DEFAULT_PLATE_MAP.get(plate.id), locale);
        const yearText = plate.year
          ? plate.dated
            ? String(plate.year)
            : `c.${plate.year}`
          : undatedLabel;
        const code = plate.catalogCode || plate.id;
        return {
          plateId: plate.id,
          imagePath: plate.imagePath?.trim() || null,
          monogram: code.replace(/[^a-z0-9]/gi, '').slice(-3).toUpperCase() || 'SP',
          accent: ACCENT_BY_INK[plate.accentInk] ?? accent,
          slogan: (loc.sloganPrimary || loc.title).toUpperCase(),
          meta: `${code} · ${yearText}`,
        };
      });
      const seriesTag = `SERI ${String(cluster.index).padStart(2, '0')} · ${String(
        sIdx + 1
      ).padStart(2, '0')}/${String(sheetCount).padStart(2, '0')}`;

      const paintSheet = () => {
        drawSloganSheet(
          canvas,
          locCluster.archiveLabel,
          seriesTag,
          items,
          accent,
          footerLeft,
          'SPORA 45'
        );
      };
      paintSheet();

      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(maxAnisotropy, 4);
      textures.push(texture);

      // Coalesce artwork thumbnail arrivals into a single texture repaint per frame
      let redrawQueued = false;
      const scheduleRedraw = () => {
        if (isDisposed || redrawQueued) return;
        redrawQueued = true;
        requestAnimationFrame(() => {
          redrawQueued = false;
          if (isDisposed) return;
          paintSheet();
          texture.needsUpdate = true;
        });
      };
      items.forEach((item) => {
        const src = item.imagePath;
        if (!src || artworkThumbs.has(src)) return;
        requestArtworkThumb(src).then((thumb) => {
          if (thumb) scheduleRedraw();
        });
      });

      const material = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      materials.push(material);

      const mesh = new THREE.Mesh(geometry, material);
      const row = Math.floor(sIdx / cols);
      const rowStart = row * cols;
      const itemsInRow = Math.min(cols, sheetCount - rowStart);
      const colInRow = sIdx - rowStart;
      const x = (colInRow - (itemsInRow - 1) / 2) * SHEET_SPACING_X;
      const y = ((rows - 1) / 2 - row) * SHEET_SPACING_Y;
      const z = (rand() - 0.5) * 0.08;
      mesh.position.set(x, y, z);
      mesh.rotation.set((rand() - 0.5) * 0.06, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.05);
      mesh.userData.clusterId = cluster.id;
      mesh.userData.meshKind = 'slogan';
      mesh.userData.plateIds = chunk.map((plate) => plate.id);
      mesh.userData.slotCount = items.length;
      mesh.layers.enable(1);
      mesh.visible = false;
      wallGroup.add(mesh);
      wallSheets.push({
        mesh,
        material,
        clusterId: cluster.id,
        clusterIndex,
        baseY: y,
        phase: rand() * Math.PI * 2,
        years: chunk.map((plate) => plate.year),
      });
      pickables.push(mesh);
    });

    group.add(wallGroup);
    walls.push({ cluster, clusterIndex, group: wallGroup, sheets: wallSheets });
  });

  const update = (frame: AestheticFrame, presence: number) => {
    const visible = presence > 0.015;
    group.visible = visible;
    if (!visible) {
      walls.forEach((wall) => {
        wall.group.visible = false;
        wall.sheets.forEach((sheet) => {
          sheet.mesh.visible = false;
        });
      });
      return;
    }

    const focus = frame.selectedId || frame.hoveredId;
    for (const wall of walls) {
      const pos = frame.positions[wall.clusterIndex];
      if (!pos) {
        wall.group.visible = false;
        continue;
      }
      const isSelected = frame.selectedId === wall.cluster.id;
      const isHovered = frame.hoveredId === wall.cluster.id;
      const isRelated =
        !!focus &&
        (wall.cluster.id === focus || wall.cluster.connections.includes(focus));
      const persistence = getClusterPersistenceAtYear(wall.cluster, frame.activeYear);

      wall.group.visible = true;
      wall.group.position.copy(pos);
      wall.group.quaternion.copy(frame.cameraQuaternion);
      if (!frame.reducedMotion) {
        _euler.set(
          Math.sin(frame.elapsed * 0.5 * frame.motionFactor + wall.cluster.index) * 0.018,
          Math.cos(frame.elapsed * 0.42 * frame.motionFactor + wall.cluster.index) * 0.024,
          0
        );
        _q.setFromEuler(_euler);
        wall.group.quaternion.multiply(_q);
      }
      const focusScale = isSelected ? 1.12 : isHovered ? 1.07 : 1;
      const scale = presence * (0.7 + persistence * 0.28) * focusScale;
      wall.group.scale.setScalar(scale);

      const baseOpacity = focus
        ? isSelected || isHovered
          ? 1
          : isRelated
            ? 0.92
            : 0.32
        : 0.86 + persistence * 0.1;
      const sheetOpacity = Math.min(1, baseOpacity * presence);

      for (const sheet of wall.sheets) {
        sheet.mesh.visible = presence > 0.03;
        sheet.material.opacity = sheetOpacity;
        // Year scrubber response: sheets carrying plates from the active year
        // lift to full newsprint brightness and expand slightly.
        const yearHit =
          frame.activeYear !== null &&
          sheet.years.some((y) => y === frame.activeYear);
        const brightness = yearHit ? 1 : 0.78;
        sheet.material.color.setRGB(brightness, brightness, brightness);
        sheet.mesh.scale.setScalar(yearHit ? 1.04 : 1);
        if (frame.reducedMotion) {
          sheet.mesh.position.y = sheet.baseY;
        } else {
          const float =
            Math.sin(frame.elapsed * 0.5 * frame.motionFactor + sheet.phase) * 0.012;
          sheet.mesh.position.y = sheet.baseY + float;
        }
      }
    }
  };

  const dispose = () => {
    isDisposed = true;
    geometry.dispose();
    textures.forEach((t) => t.dispose());
    materials.forEach((m) => m.dispose());
    walls.length = 0;
    pickables.length = 0;
    textures.length = 0;
    materials.length = 0;
  };

  return { group, pickables, update, dispose };
}

/* ------------------------------------------------------------------ *
 * 2. Constellation Atlas — stars per work, lines per series connection
 * ------------------------------------------------------------------ */

interface StarEntry {
  clusterIndex: number;
  offset: THREE.Vector3;
  year: number | null;
  dated: boolean;
  phase: number;
  twinkleSpeed: number;
}

interface ConstellationEdge {
  sourceIdx: number;
  targetIdx: number;
  sourceId: string;
  targetId: string;
  lift: number;
  bow: number;
}

const STAR_SEGMENTS = 12;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export function createConstellationLayer(
  clusters: StrainCluster[],
  plates: ArchivePlate[],
  pixelRatio = 1
): ConstellationLayerHandle {
  const group = new THREE.Group();
  group.name = 'spora-constellation';
  group.visible = false;

  const stars: StarEntry[] = [];

  clusters.forEach((cluster, clusterIndex) => {
    const clusterPlates = plates.filter((p) => p.clusterId === cluster.id);
    const n = clusterPlates.length;
    const rand = makeRand(cluster.index * 4099 + 7);
    clusterPlates.forEach((plate, i) => {
      const yUnit = n === 1 ? 0 : 1 - ((i + 0.5) / n) * 2;
      const ringR = Math.sqrt(Math.max(0, 1 - yUnit * yUnit));
      const theta = GOLDEN_ANGLE * i + cluster.index * 0.77 + (rand() - 0.5) * 0.5;
      const dist = cluster.radius * (1.1 + rand() * 0.95);
      const offset = new THREE.Vector3(
        Math.cos(theta) * ringR * dist,
        yUnit * dist * 0.62 + (rand() - 0.5) * 0.2,
        Math.sin(theta) * ringR * dist
      );
      stars.push({
        clusterIndex,
        offset,
        year: plate.year,
        dated: plate.dated,
        phase: rand() * Math.PI * 2,
        twinkleSpeed: 0.7 + rand() * 1.1,
      });
    });
  });

  // --- Stars (single Points draw call, custom glow shader) ---
  const starCount = stars.length;
  const starPositions = new Float32Array(Math.max(1, starCount) * 3);
  const starColors = new Float32Array(Math.max(1, starCount) * 3);
  const starSizes = new Float32Array(Math.max(1, starCount));
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));

  const starUniforms = {
    uOpacity: { value: 0 },
    uPixelRatio: { value: pixelRatio },
  };

  const starMat = new THREE.ShaderMaterial({
    uniforms: starUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute vec3 aColor;
      uniform float uPixelRatio;
      varying vec3 vColor;
      void main() {
        vColor = aColor;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (175.0 / max(2.0, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      void main() {
        vec2 p = gl_PointCoord - vec2(0.5);
        float d = length(p) * 2.0;
        float core = 1.0 - smoothstep(0.0, 0.55, d);
        float halo = (1.0 - smoothstep(0.2, 1.0, d)) * 0.42;
        float alpha = clamp(core + halo, 0.0, 1.0) * uOpacity;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
  });

  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.frustumCulled = false;
  group.add(starPoints);

  // --- Constellation lines (LineSegments over bowed connections) ---
  const edges: ConstellationEdge[] = [];
  const seenPairs = new Set<string>();
  clusters.forEach((src, srcIdx) => {
    src.connections.forEach((targetId) => {
      const tgtIdx = clusters.findIndex((c) => c.id === targetId);
      if (tgtIdx < 0 || tgtIdx === srcIdx) return;
      const pairKey = srcIdx < tgtIdx ? `${srcIdx}-${tgtIdx}` : `${tgtIdx}-${srcIdx}`;
      if (seenPairs.has(pairKey)) return;
      seenPairs.add(pairKey);
      edges.push({
        sourceIdx: srcIdx,
        targetIdx: tgtIdx,
        sourceId: src.id,
        targetId,
        lift: 0.45 + (edges.length % 4) * 0.22,
        bow: 0.86 + (edges.length % 3) * 0.05,
      });
    });
  });

  const lineVertexCount = Math.max(1, edges.length * STAR_SEGMENTS * 2);
  const linePositions = new Float32Array(lineVertexCount * 3);
  const lineColors = new Float32Array(lineVertexCount * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));
  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const lineSegments = new THREE.LineSegments(lineGeo, lineMat);
  lineSegments.frustumCulled = false;
  group.add(lineSegments);

  const clusterFocusState = new Uint8Array(clusters.length); // 0 dim, 1 related, 2 focused
  const clusterPersist = new Float32Array(clusters.length);

  const update = (frame: AestheticFrame, presence: number) => {
    const visible = presence > 0.015;
    group.visible = visible;
    if (!visible) return;

    const focus = frame.selectedId || frame.hoveredId;
    for (let ci = 0; ci < clusters.length; ci++) {
      const cluster = clusters[ci];
      clusterPersist[ci] = getClusterPersistenceAtYear(cluster, frame.activeYear);
      if (!focus) {
        clusterFocusState[ci] = 1;
      } else if (cluster.id === frame.selectedId || cluster.id === frame.hoveredId) {
        clusterFocusState[ci] = 2;
      } else if (cluster.connections.includes(focus)) {
        clusterFocusState[ci] = 1;
      } else {
        clusterFocusState[ci] = 0;
      }
    }

    // Update stars
    const posAttr = starGeo.getAttribute('position') as THREE.BufferAttribute;
    const colAttr = starGeo.getAttribute('aColor') as THREE.BufferAttribute;
    const sizeAttr = starGeo.getAttribute('aSize') as THREE.BufferAttribute;
    const posArray = posAttr.array as Float32Array;
    const colArray = colAttr.array as Float32Array;
    const sizeArray = sizeAttr.array as Float32Array;

    for (let i = 0; i < stars.length; i++) {
      const star = stars[i];
      const base = frame.positions[star.clusterIndex];
      const ox = base ? base.x : 0;
      const oy = base ? base.y : 0;
      const oz = base ? base.z : 0;
      posArray[i * 3] = ox + star.offset.x;
      posArray[i * 3 + 1] = oy + star.offset.y;
      posArray[i * 3 + 2] = oz + star.offset.z;

      const persistence = clusterPersist[star.clusterIndex] ?? 0.5;
      const yearMatch = star.dated && star.year === frame.activeYear;
      const focusState = clusterFocusState[star.clusterIndex] ?? 1;

      let r = 0.95;
      let g = 0.92;
      let b = 0.86;
      let brightness = 0.42 + persistence * 0.32 + (star.dated ? 0.08 : -0.06);
      let size = 0.42 + persistence * 0.3 + (star.dated ? 0.06 : -0.1);

      if (focus) {
        if (focusState === 0) {
          brightness = 0.2;
          size = 0.36;
        } else if (yearMatch) {
          r = 1.0;
          g = 0.42;
          b = 0.4;
          brightness = focusState === 2 ? 1.05 : 0.9;
          size = focusState === 2 ? 1.08 : 0.92;
        } else {
          brightness = focusState === 2 ? 0.95 : 0.78;
          size = 0.62 + persistence * 0.24 + (focusState === 2 ? 0.16 : 0);
          if (focusState === 1) {
            r = 0.86;
            g = 0.82;
            b = 0.74;
            brightness *= 0.82;
          }
        }
      } else if (yearMatch) {
        r = 1.0;
        g = 0.45;
        b = 0.43;
        brightness = 1.0;
        size = 1.0 + persistence * 0.18;
      }

      const twinkle = frame.reducedMotion
        ? 1
        : 0.8 + 0.2 * Math.sin(frame.elapsed * star.twinkleSpeed * frame.motionFactor + star.phase);
      const lum = brightness * twinkle;
      colArray[i * 3] = r * lum;
      colArray[i * 3 + 1] = g * lum;
      colArray[i * 3 + 2] = b * lum;
      sizeArray[i] = Math.max(0.08, size);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sizeAttr.needsUpdate = true;
    starUniforms.uOpacity.value = presence;

    // Update constellation lines
    if (edges.length > 0) {
      const lPosAttr = lineGeo.getAttribute('position') as THREE.BufferAttribute;
      const lColAttr = lineGeo.getAttribute('color') as THREE.BufferAttribute;
      const lPos = lPosAttr.array as Float32Array;
      const lCol = lColAttr.array as Float32Array;
      let v = 0;
      for (const edge of edges) {
        const a = frame.positions[edge.sourceIdx];
        const b = frame.positions[edge.targetIdx];
        if (!a || !b) {
          for (let s = 0; s < STAR_SEGMENTS * 2; s++) {
            lPos[v * 3] = 0;
            lPos[v * 3 + 1] = -999;
            lPos[v * 3 + 2] = 0;
            lCol[v * 3] = 0;
            lCol[v * 3 + 1] = 0;
            lCol[v * 3 + 2] = 0;
            v += 1;
          }
          continue;
        }
        _quadMid.set(
          (a.x + b.x) * 0.5 * edge.bow,
          (a.y + b.y) * 0.5 + edge.lift,
          (a.z + b.z) * 0.5 * edge.bow
        );
        const vitality = (clusterPersist[edge.sourceIdx] + clusterPersist[edge.targetIdx]) * 0.5;
        let cr = 0.56;
        let cg = 0.53;
        let cb = 0.45;
        let lum = 0.24 + vitality * 0.62;
        if (focus) {
          const connected = edge.sourceId === focus || edge.targetId === focus;
          if (connected) {
            cr = 0.95;
            cg = 0.36;
            cb = 0.36;
            lum = 0.62 + vitality * 0.38;
          } else {
            cr = 0.42;
            cg = 0.4;
            cb = 0.38;
            lum = 0.14;
          }
        }
        for (let s = 0; s < STAR_SEGMENTS; s++) {
          const t0 = s / STAR_SEGMENTS;
          const t1 = (s + 1) / STAR_SEGMENTS;
          const inv0 = 1 - t0;
          const inv1 = 1 - t1;
          _quadA.set(
            inv0 * inv0 * a.x + 2 * inv0 * t0 * _quadMid.x + t0 * t0 * b.x,
            inv0 * inv0 * a.y + 2 * inv0 * t0 * _quadMid.y + t0 * t0 * b.y,
            inv0 * inv0 * a.z + 2 * inv0 * t0 * _quadMid.z + t0 * t0 * b.z
          );
          _quadB.set(
            inv1 * inv1 * a.x + 2 * inv1 * t1 * _quadMid.x + t1 * t1 * b.x,
            inv1 * inv1 * a.y + 2 * inv1 * t1 * _quadMid.y + t1 * t1 * b.y,
            inv1 * inv1 * a.z + 2 * inv1 * t1 * _quadMid.z + t1 * t1 * b.z
          );
          lPos[v * 3] = _quadA.x;
          lPos[v * 3 + 1] = _quadA.y;
          lPos[v * 3 + 2] = _quadA.z;
          lCol[v * 3] = cr * lum;
          lCol[v * 3 + 1] = cg * lum;
          lCol[v * 3 + 2] = cb * lum;
          v += 1;
          lPos[v * 3] = _quadB.x;
          lPos[v * 3 + 1] = _quadB.y;
          lPos[v * 3 + 2] = _quadB.z;
          lCol[v * 3] = cr * lum;
          lCol[v * 3 + 1] = cg * lum;
          lCol[v * 3 + 2] = cb * lum;
          v += 1;
        }
      }
      lPosAttr.needsUpdate = true;
      lColAttr.needsUpdate = true;
    }
    lineMat.opacity = 0.85 * presence;
  };

  const dispose = () => {
    starGeo.dispose();
    starMat.dispose();
    lineGeo.dispose();
    lineMat.dispose();
    stars.length = 0;
    edges.length = 0;
  };

  return { group, update, dispose };
}

/* ------------------------------------------------------------------ *
 * 3. Transmission Filaments — glowing obsidian node beacons
 * ------------------------------------------------------------------ */

interface FilamentNodeGlow {
  cluster: StrainCluster;
  clusterIndex: number;
  halo: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
  core: THREE.Sprite;
  coreMat: THREE.SpriteMaterial;
  phase: number;
}

export interface FilamentsLayerHandle {
  group: THREE.Group;
  update: (frame: AestheticFrame, presence: number) => void;
  dispose: () => void;
}

export function createFilamentsLayer(
  clusters: StrainCluster[],
  glowTexture: THREE.Texture
): FilamentsLayerHandle {
  const group = new THREE.Group();
  group.name = 'spora-filament-nodes';
  group.visible = false;
  const nodes: FilamentNodeGlow[] = [];

  clusters.forEach((cluster, clusterIndex) => {
    const haloMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xdc2626,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const halo = new THREE.Sprite(haloMat);
    const coreMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xfff1e8,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const core = new THREE.Sprite(coreMat);
    group.add(halo, core);
    nodes.push({
      cluster,
      clusterIndex,
      halo,
      haloMat,
      core,
      coreMat,
      phase: clusterIndex * 1.37,
    });
  });

  const update = (frame: AestheticFrame, presence: number) => {
    const visible = presence > 0.015;
    group.visible = visible;
    if (!visible) return;
    const focus = frame.selectedId || frame.hoveredId;

    for (const node of nodes) {
      const pos = frame.positions[node.clusterIndex];
      if (!pos) {
        node.halo.visible = false;
        node.core.visible = false;
        continue;
      }
      node.halo.visible = true;
      node.core.visible = true;

      const persistence = getClusterPersistenceAtYear(
        node.cluster,
        frame.activeYear
      );
      const isFocused =
        frame.selectedId === node.cluster.id ||
        frame.hoveredId === node.cluster.id;
      const isRelated =
        !!focus &&
        (node.cluster.id === focus ||
          node.cluster.connections.includes(focus));

      const focusVisibility = isFocused ? 1 : isRelated ? 0.55 : 0.12;
      const visibility = focus ? focusVisibility : 0.55 + persistence * 0.4;
      const pulse = frame.reducedMotion
        ? 1
        : 0.86 +
          0.14 *
            Math.sin(frame.elapsed * 1.6 * frame.motionFactor + node.phase);
      const baseScale =
        node.cluster.radius *
        (0.85 + persistence * 0.45) *
        (0.45 + 0.55 * presence) *
        (isFocused ? 1.22 : isRelated ? 1.08 : 1);

      node.halo.position.copy(pos);
      node.core.position.copy(pos);
      node.halo.scale.setScalar(baseScale * 2.2 * pulse);
      node.core.scale.setScalar(baseScale * 0.72 * (isFocused ? 1.18 : 1));
      node.haloMat.opacity = Math.min(1, visibility * 0.42 * presence);
      node.coreMat.opacity = Math.min(1, visibility * 0.95 * presence);

      if (isFocused) {
        node.haloMat.color.setRGB(0.96, 0.25, 0.37);
        node.coreMat.color.setRGB(1, 0.94, 0.9);
      } else if (focus && !isRelated) {
        node.haloMat.color.setRGB(0.55, 0.14, 0.16);
        node.coreMat.color.setRGB(0.78, 0.72, 0.7);
      } else {
        node.haloMat.color.setRGB(0.86, 0.15, 0.23);
        node.coreMat.color.setRGB(0.97, 0.89, 0.84);
      }
    }
  };

  const dispose = () => {
    nodes.forEach((node) => {
      node.haloMat.dispose();
      node.coreMat.dispose();
    });
    nodes.length = 0;
  };

  return { group, update, dispose };
}
