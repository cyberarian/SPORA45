import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ArchivePlate, StrainCluster } from '../data/reformasiArchive';
import {
  getArtworkThumb,
  requestArtworkThumb,
  type AestheticFrame,
} from './aestheticLayers';

/* ------------------------------------------------------------------ *
 * 4. Rubix — one real cube per series, stickers are that series' works
 *    Big series get a 3x3x3 cube, small series get a 2x2x2 cube.
 * ------------------------------------------------------------------ */

export type RubixMove = {
  axis: 'x' | 'y' | 'z';
  layer: -1 | 0 | 1;
  dir: 1 | -1;
};

export type RubixLayout = keyof StrainCluster['positions'];

export interface RubixCubeState {
  solved: boolean;
  /** Moves from the solved state that produced the current cube state. */
  scramble: RubixMove[];
  cubies: Array<{
    p: [number, number, number];
    q: [number, number, number, number];
  }> | null;
}

export interface RubixPersistedState {
  started: boolean;
  /** Per-series cube state, keyed by cluster id. */
  cubes: Record<string, RubixCubeState>;
}

export function createRubixPersistedState(): RubixPersistedState {
  return { started: false, cubes: {} };
}

export interface RubixLayerHandle {
  group: THREE.Group;
  pickables: THREE.Object3D[];
  update: (frame: AestheticFrame, presence: number, layout: RubixLayout) => void;
  scramble: () => void;
  solve: () => void;
  dispose: () => void;
}

interface StickerEntry {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  texture: THREE.CanvasTexture;
  clusterId: string;
  outward: THREE.Vector3;
  baseLocal: THREE.Vector3;
  lift: number;
  lum: number;
}

interface CubieEntry {
  index: number;
  group: THREE.Group;
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  stickers: StickerEntry[];
}

interface CubeEntry {
  cluster: StrainCluster;
  root: THREE.Group;
  spin: THREE.Group;
  stage: THREE.Group;
  pivot: THREE.Group;
  cubies: CubieEntry[];
  spacing: number;
  baseScale: number;
  phase: number;
  state: RubixCubeState;
  queue: Array<{ move: RubixMove; op: 'scramble' | 'solve' }>;
  active: {
    move: RubixMove;
    selected: CubieEntry[];
    t: number;
    duration: number;
  } | null;
}

const CUBIE_SIZE = 0.95;
const STICKER_SIZE = 0.84;
const STICKER_OFFSET = CUBIE_SIZE / 2 + 0.006;
const CUBE_PRESENCE_SCALE = 1.0;
const SMALL_CUBE_SCALE = 1.18;
/** Series under this many illustrated works use a 2x2 cube to limit sticker repeats. */
const SMALL_SERIES_THRESHOLD = 24;
const STICKER_CANVAS = 128;
const SCRAMBLE_MOVES = 8;

const ACCENT_HEX: Record<ArchivePlate['accentInk'], string> = {
  crimson: '#b91c1c',
  vermilion: '#c2410c',
  ochre: '#a16207',
  charcoal: '#2f2c26',
};

const AXIS_VECTORS: Record<RubixMove['axis'], THREE.Vector3> = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
};

const FACE_DEFS: Array<{
  axis: 'x' | 'y' | 'z';
  sign: 1 | -1;
  rot: [number, number, number];
}> = [
  { axis: 'z', sign: 1, rot: [0, 0, 0] },
  { axis: 'z', sign: -1, rot: [0, Math.PI, 0] },
  { axis: 'x', sign: 1, rot: [0, Math.PI / 2, 0] },
  { axis: 'x', sign: -1, rot: [0, -Math.PI / 2, 0] },
  { axis: 'y', sign: 1, rot: [-Math.PI / 2, 0, 0] },
  { axis: 'y', sign: -1, rot: [Math.PI / 2, 0, 0] },
];

const _moveQuat = new THREE.Quaternion();

function makeRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function shuffleDeterministic<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rand = makeRand(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function compareByYear(a: ArchivePlate, b: ArchivePlate): number {
  const ay = a.year ?? 9999;
  const by = b.year ?? 9999;
  if (ay !== by) return ay - by;
  return a.id.localeCompare(b.id);
}

/**
 * Fills `slots` stickers from one series, spread evenly across its timeline.
 * Small series repeat works; large series drop the extras.
 */
function selectSeriesPlates(list: ArchivePlate[], slots: number, seed: number): ArchivePlate[] {
  const n = list.length;
  if (n === 0) return [];
  const picked: ArchivePlate[] = [];
  for (let k = 0; k < slots; k++) {
    const idx = Math.min(n - 1, Math.floor(((k + 0.5) * n) / slots));
    picked.push(list[idx]);
  }
  return shuffleDeterministic(picked, seed);
}

function generateScramble(
  seed: number,
  count: number,
  order: 2 | 3
): RubixMove[] {
  const rand = makeRand(seed);
  const axes: Array<RubixMove['axis']> = ['x', 'y', 'z'];
  const layers: Array<RubixMove['layer']> = order === 3 ? [-1, 0, 1] : [-1, 1];
  const moves: RubixMove[] = [];
  let lastAxis: RubixMove['axis'] | null = null;
  for (let i = 0; i < count; i++) {
    let axis = axes[Math.floor(rand() * axes.length)];
    if (axis === lastAxis) {
      axis = axes[(axes.indexOf(axis) + 1 + Math.floor(rand() * 2)) % axes.length];
    }
    const layer = layers[Math.floor(rand() * layers.length)];
    const dir: 1 | -1 = rand() < 0.5 ? -1 : 1;
    moves.push({ axis, layer, dir });
    lastAxis = axis;
  }
  return moves;
}

function paintSticker(
  canvas: HTMLCanvasElement,
  plate: ArchivePlate,
  thumb: HTMLCanvasElement | null
): void {
  const size = canvas.width;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const accent = ACCENT_HEX[plate.accentInk] ?? '#2f2c26';
  const inset = Math.round(size * 0.05);
  const inner = size - inset * 2;

  // Accent ink frame, drawn from the print palette of the work
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.beginPath();
  ctx.rect(inset, inset, inner, inner);
  ctx.clip();

  if (thumb) {
    const sw = thumb.width;
    const sh = thumb.height;
    const crop = Math.min(sw, sh);
    const sx = (sw - crop) * 0.5;
    const sy = (sh - crop) * 0.42;
    ctx.drawImage(thumb, sx, sy, crop, crop, inset, inset, inner, inner);
  } else {
    // Typographic fallback for works without a digitized scan
    ctx.fillStyle = '#19171d';
    ctx.fillRect(inset, inset, inner, inner);
    const monogram =
      (plate.catalogCode || plate.id)
        .replace(/[^a-z0-9]/gi, '')
        .slice(-3)
        .toUpperCase() || 'SP';
    ctx.fillStyle = '#e8e1cf';
    ctx.font = `700 ${Math.round(size * 0.34)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(monogram, size / 2, size / 2 - size * 0.03);
  }

  // Bottom catalog strip
  const stripH = Math.round(size * 0.16);
  const stripY = inset + inner - stripH;
  ctx.fillStyle = 'rgba(9, 9, 12, 0.9)';
  ctx.fillRect(inset, stripY, inner, stripH);

  const code = (plate.catalogCode || plate.id).toUpperCase();
  let fontSize = Math.round(size * 0.078);
  ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
  while (fontSize > 7 && ctx.measureText(code).width > inner - 14) {
    fontSize -= 1;
    ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;
  }
  ctx.fillStyle = '#f2f0eb';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, inset + 7, stripY + stripH / 2 + 0.5);

  // Tiny accent tick on the strip's right edge
  ctx.fillStyle = accent;
  ctx.fillRect(inset + inner - 5, stripY + 5, 3, stripH - 10);
  ctx.restore();

  // Inner hairline so the print reads as a pasted sticker
  ctx.strokeStyle = 'rgba(8, 8, 10, 0.62)';
  ctx.lineWidth = Math.max(1.5, size * 0.008);
  ctx.strokeRect(inset + 0.5, inset + 0.5, inner - 1, inner - 1);
}

export function createRubixLayer(
  clusters: StrainCluster[],
  plates: ArchivePlate[],
  persisted: RubixPersistedState,
  initialLayout: RubixLayout,
  onSolvedChange: (solved: boolean) => void,
  maxAnisotropy = 4
): RubixLayerHandle {
  const group = new THREE.Group();
  group.name = 'spora-rubix';
  group.visible = false;

  const bodyGeo = new RoundedBoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE, 4, 0.085);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x121218,
    roughness: 0.3,
    metalness: 0.55,
    transparent: true,
    opacity: 1,
  });
  const stickerGeo = new THREE.PlaneGeometry(STICKER_SIZE, STICKER_SIZE);

  const cubes: CubeEntry[] = [];
  const pickables: THREE.Object3D[] = [];
  const clusterMap = new Map(clusters.map((c) => [c.id, c]));
  let isDisposed = false;

  clusters.forEach((cluster) => {
    const seriesPlates = plates
      .filter((p) => p.clusterId === cluster.id && Boolean(p.imagePath?.trim()))
      .sort(compareByYear);
    if (seriesPlates.length === 0) return;

    const order: 2 | 3 = seriesPlates.length >= SMALL_SERIES_THRESHOLD ? 3 : 2;
    const coords = order === 3 ? [-1, 0, 1] : [-1, 1];
    const spacing = order === 3 ? 1 : 0.5;
    const slots = order * order * 6;
    const selectedPlates = selectSeriesPlates(
      seriesPlates,
      slots,
      1945 + cluster.index * 131
    );

    const root = new THREE.Group();
    root.name = `spora-rubix-${cluster.id}`;
    const [sx, sy, sz] = cluster.positions[initialLayout];
    root.position.set(sx, sy, sz);
    const spin = new THREE.Group();
    const stage = new THREE.Group();
    const pivot = new THREE.Group();
    spin.add(stage);
    spin.add(pivot);
    root.add(spin);
    group.add(root);

    const cubies: CubieEntry[] = [];
    let plateCursor = 0;
    let cubieIndex = 0;

    for (const x of coords) {
      for (const y of coords) {
        for (const z of coords) {
          if (order === 3 && x === 0 && y === 0 && z === 0) continue;

          const cubieGroup = new THREE.Group();
          const body = new THREE.Mesh(bodyGeo, bodyMat);
          body.layers.enable(1);
          body.userData.meshKind = 'rubix-body';
          body.userData.clusterId = cluster.id;
          cubieGroup.add(body);

          const cubie: CubieEntry = {
            index: cubieIndex,
            group: cubieGroup,
            pos: new THREE.Vector3(x, y, z),
            quat: new THREE.Quaternion(),
            stickers: [],
          };

          for (const face of FACE_DEFS) {
            const coord = face.axis === 'x' ? x : face.axis === 'y' ? y : z;
            if (coord !== face.sign) continue;

            const plate = selectedPlates[plateCursor] ?? null;
            plateCursor += 1;
            if (!plate) continue;

            const canvas = document.createElement('canvas');
            canvas.width = STICKER_CANVAS;
            canvas.height = STICKER_CANVAS;
            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            texture.anisotropy = Math.min(maxAnisotropy, 4);

            const material = new THREE.MeshBasicMaterial({
              map: texture,
              transparent: true,
              opacity: 1,
              toneMapped: false,
            });

            const paint = () => {
              paintSticker(canvas, plate, getArtworkThumb(plate.imagePath));
            };
            paint();
            const src = plate.imagePath?.trim();
            if (src && !getArtworkThumb(src)) {
              requestArtworkThumb(src).then((thumb) => {
                if (isDisposed || !thumb) return;
                paint();
                texture.needsUpdate = true;
              });
            }

            const mesh = new THREE.Mesh(stickerGeo, material);
            mesh.layers.enable(1);
            mesh.userData.meshKind = 'rubix-sticker';
            mesh.userData.clusterId = plate.clusterId;
            mesh.userData.plateId = plate.id;

            const axisVec = AXIS_VECTORS[face.axis];
            const baseLocal = axisVec.clone().multiplyScalar(face.sign * STICKER_OFFSET);
            mesh.position.copy(baseLocal);
            mesh.rotation.set(face.rot[0], face.rot[1], face.rot[2]);
            cubieGroup.add(mesh);

            cubie.stickers.push({
              mesh,
              material,
              texture,
              clusterId: plate.clusterId,
              outward: axisVec.clone().multiplyScalar(face.sign),
              baseLocal,
              lift: 0,
              lum: 1,
            });
            pickables.push(mesh);
          }

          pickables.push(body);
          cubieGroup.position.set(x * spacing, y * spacing, z * spacing);
          stage.add(cubieGroup);
          cubies.push(cubie);
          cubieIndex += 1;
        }
      }
    }

    const state =
      persisted.cubes[cluster.id] ??
      (persisted.cubes[cluster.id] = {
        solved: true,
        scramble: [],
        cubies: null,
      });

    // Restore any cube state saved before a layer rebuild (locale change, etc.)
    if (state.cubies && state.cubies.length === cubies.length) {
      state.cubies.forEach((snap, i) => {
        const cubie = cubies[i];
        cubie.pos.set(snap.p[0], snap.p[1], snap.p[2]);
        cubie.quat.set(snap.q[0], snap.q[1], snap.q[2], snap.q[3]).normalize();
      });
    } else if (state.scramble.length > 0) {
      for (const move of state.scramble) {
        for (const cubie of cubies) {
          if (Math.round(cubie.pos[move.axis]) === move.layer) {
            applyQuarterTurn(cubie, move);
          }
        }
      }
    }
    for (const cubie of cubies) {
      cubie.group.position.set(
        cubie.pos.x * spacing,
        cubie.pos.y * spacing,
        cubie.pos.z * spacing
      );
      cubie.group.quaternion.copy(cubie.quat);
    }

    cubes.push({
      cluster,
      root,
      spin,
      stage,
      pivot,
      cubies,
      spacing,
      baseScale: CUBE_PRESENCE_SCALE * (order === 2 ? SMALL_CUBE_SCALE : 1),
      phase: cluster.index * 1.7,
      state,
      queue: [],
      active: null,
    });
  });

  let requested: 'scramble' | 'solve' | null = null;
  let lastNotified: boolean | null = null;

  const syncPersistedCubies = (cube: CubeEntry) => {
    cube.state.cubies = cube.cubies.map((c) => ({
      p: [Math.round(c.pos.x), Math.round(c.pos.y), Math.round(c.pos.z)],
      q: [c.quat.x, c.quat.y, c.quat.z, c.quat.w],
    }));
  };

  const settleCubie = (cube: CubeEntry, cubie: CubieEntry) => {
    cube.stage.add(cubie.group);
    cubie.group.position.set(
      cubie.pos.x * cube.spacing,
      cubie.pos.y * cube.spacing,
      cubie.pos.z * cube.spacing
    );
    cubie.group.quaternion.copy(cubie.quat);
  };

  function applyQuarterTurn(cubie: CubieEntry, move: RubixMove) {
    _moveQuat.setFromAxisAngle(AXIS_VECTORS[move.axis], (move.dir * Math.PI) / 2);
    cubie.pos.applyQuaternion(_moveQuat).round();
    cubie.quat.premultiply(_moveQuat).normalize();
  }

  const isAllSolved = () =>
    cubes.every(
      (cube) =>
        !cube.active && cube.queue.length === 0 && cube.state.scramble.length === 0
    );

  const notifySolved = (solved: boolean) => {
    if (solved === lastNotified) return;
    lastNotified = solved;
    onSolvedChange(solved);
  };

  const beginMove = (
    cube: CubeEntry,
    item: { move: RubixMove; op: 'scramble' | 'solve' },
    instant: boolean
  ) => {
    const selected = cube.cubies.filter(
      (c) => Math.round(c.pos[item.move.axis]) === item.move.layer
    );
    for (const cubie of selected) applyQuarterTurn(cubie, item.move);

    if (item.op === 'scramble') cube.state.scramble.push(item.move);
    else cube.state.scramble.pop();
    cube.state.solved = cube.state.scramble.length === 0;

    if (instant) {
      for (const cubie of selected) settleCubie(cube, cubie);
    } else {
      // Cubie groups keep their pre-turn local transforms while the pivot swings
      for (const cubie of selected) cube.pivot.add(cubie.group);
      cube.active = {
        move: item.move,
        selected,
        t: 0,
        duration: item.op === 'scramble' ? 0.24 : 0.22,
      };
    }
    syncPersistedCubies(cube);
  };

  const drainInstant = (cube: CubeEntry) => {
    while (cube.queue.length > 0) {
      beginMove(cube, cube.queue.shift()!, true);
    }
    cube.state.solved = cube.state.scramble.length === 0;
  };

  const orderOf = (cube: CubeEntry): 2 | 3 =>
    cube.cubies.length === 8 ? 2 : 3;

  const startScramble = (cube: CubeEntry, instant: boolean, seed: number) => {
    cube.state.solved = false;
    const moves = generateScramble(seed, SCRAMBLE_MOVES, orderOf(cube));
    for (const move of moves) cube.queue.push({ move, op: 'scramble' });
    if (instant) drainInstant(cube);
    else if (!cube.active) beginMove(cube, cube.queue.shift()!, false);
  };

  const startSolve = (cube: CubeEntry, instant: boolean) => {
    if (cube.state.scramble.length === 0) return;
    const inverse = cube.state.scramble.toReversed().map((m) => ({
      move: {
        axis: m.axis,
        layer: m.layer,
        dir: (m.dir === 1 ? -1 : 1) as 1 | -1,
      },
      op: 'solve' as const,
    }));
    for (const item of inverse) cube.queue.push(item);
    if (instant) drainInstant(cube);
    else if (!cube.active) beginMove(cube, cube.queue.shift()!, false);
  };

  if (persisted.started) {
    for (const cube of cubes) {
      cube.state.solved = cube.state.scramble.length === 0;
    }
    notifySolved(isAllSolved());
  }

  const update = (frame: AestheticFrame, presence: number, layout: RubixLayout) => {
    const visible = presence > 0.015;
    group.visible = visible;
    if (!visible) {
      for (const p of pickables) p.visible = false;
      return;
    }

    const pickable = presence > 0.35;
    for (const p of pickables) p.visible = pickable;

    const easedPresence = presence * presence * (3 - 2 * presence);
    const opacity = Math.min(1, presence);
    bodyMat.opacity = opacity;
    const elapsed = frame.elapsed * frame.motionFactor;
    const anyBusy = cubes.some((cube) => cube.active || cube.queue.length > 0);

    // One-shot commands from the dock, then first-visit auto scramble.
    // The button acts on every cube at the same time.
    if (requested) {
      const cmd = requested;
      requested = null;
      if (!anyBusy) {
        const seedBase = Date.now() % 2147483647;
        cubes.forEach((cube, i) => {
          if (cmd === 'scramble' && cube.state.scramble.length === 0) {
            startScramble(cube, frame.reducedMotion, seedBase + i * 977);
          } else if (cmd === 'solve' && cube.state.scramble.length > 0) {
            startSolve(cube, frame.reducedMotion);
          }
        });
      }
    }
    if (!persisted.started && !anyBusy) {
      persisted.started = true;
      const seedBase = Date.now() % 2147483647;
      cubes.forEach((cube, i) => {
        startScramble(cube, frame.reducedMotion, seedBase + i * 977);
      });
    }

    // Sticker highlight focus
    const focus = frame.selectedId || frame.hoveredId;

    for (const cube of cubes) {
      // Cube position glides to the active layout spot
      const [tx, ty, tz] = cube.cluster.positions[layout];
      if (frame.reducedMotion) {
        cube.root.position.set(tx, ty, tz);
      } else {
        cube.root.position.x = THREE.MathUtils.damp(cube.root.position.x, tx, 3.8, frame.delta);
        cube.root.position.y = THREE.MathUtils.damp(cube.root.position.y, ty, 3.8, frame.delta);
        cube.root.position.z = THREE.MathUtils.damp(cube.root.position.z, tz, 3.8, frame.delta);
      }

      // Cube motion and presence settle
      cube.spin.scale.setScalar(cube.baseScale * (0.86 + easedPresence * 0.14));
      const baseYaw = 0.62 + cube.phase * 0.2;
      if (frame.reducedMotion) {
        cube.spin.rotation.set(0.34, baseYaw, 0);
        cube.spin.position.y = 0;
      } else {
        cube.spin.rotation.set(
          0.34 + Math.sin(elapsed * 0.17 + cube.phase) * 0.13,
          baseYaw + Math.sin(elapsed * 0.21 + cube.phase * 1.3) * 0.42,
          0
        );
        cube.spin.position.y = Math.sin(elapsed * 0.55 + cube.phase) * 0.07;
      }

      // Turn animation / queue pump
      if (cube.active) {
        cube.active.t = Math.min(1, cube.active.t + frame.delta / cube.active.duration);
        const eased = cube.active.t * cube.active.t * (3 - 2 * cube.active.t);
        cube.pivot.rotation[cube.active.move.axis] =
          eased * cube.active.move.dir * (Math.PI / 2);
        if (cube.active.t >= 1) {
          const finished = cube.active;
          cube.active = null;
          cube.pivot.rotation.set(0, 0, 0);
          for (const cubie of finished.selected) settleCubie(cube, cubie);
          if (cube.queue.length > 0) beginMove(cube, cube.queue.shift()!, false);
          else cube.state.solved = cube.state.scramble.length === 0;
        }
      } else if (cube.queue.length > 0) {
        if (frame.reducedMotion) drainInstant(cube);
        else beginMove(cube, cube.queue.shift()!, false);
      }

      // Sticker highlight, lift, and fade
      for (const cubieEntry of cube.cubies) {
        for (const sticker of cubieEntry.stickers) {
          const isSelected = frame.selectedId === sticker.clusterId;
          const isHovered = frame.hoveredId === sticker.clusterId;
          let targetLum = 1;
          let targetLift = 0;
          if (focus) {
            const cluster = clusterMap.get(sticker.clusterId);
            const related =
              sticker.clusterId === focus ||
              Boolean(cluster?.connections.includes(focus));
            if (isSelected || isHovered) {
              targetLum = 1.22;
              targetLift = 0.035;
            } else if (related) {
              targetLum = 0.84;
            } else {
              targetLum = 0.42;
            }
          }
          sticker.lum += (targetLum - sticker.lum) * Math.min(1, frame.delta * 9);
          sticker.lift += (targetLift - sticker.lift) * Math.min(1, frame.delta * 12);
          sticker.material.color.setScalar(sticker.lum);
          sticker.material.opacity = opacity;
          sticker.mesh.position
            .copy(sticker.baseLocal)
            .addScaledVector(sticker.outward, sticker.lift);
          sticker.mesh.scale.setScalar(1 + sticker.lift * 0.6);
        }
      }
    }

    notifySolved(isAllSolved());
  };

  const scramble = () => {
    requested = 'scramble';
  };

  const solve = () => {
    requested = 'solve';
  };

  const dispose = () => {
    isDisposed = true;
    for (const cube of cubes) {
      for (const cubie of cube.cubies) {
        for (const sticker of cubie.stickers) {
          sticker.material.dispose();
          sticker.texture.dispose();
        }
      }
      cube.queue.length = 0;
      cube.active = null;
    }
    bodyGeo.dispose();
    bodyMat.dispose();
    stickerGeo.dispose();
    group.clear();
    pickables.length = 0;
    cubes.length = 0;
  };

  return { group, pickables, update, scramble, solve, dispose };
}
