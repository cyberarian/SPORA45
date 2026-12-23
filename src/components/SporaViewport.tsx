import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ARCHIVE_PLATES,
  ArchivePlate,
  LayoutMode,
  RenderStyle,
  STRAIN_CLUSTERS,
  StrainCluster,
  formatPlateEdtfDate,
  getClusterPersistenceAtYear,
} from '../data/reformasiArchive';
import { createArtworkAtlas, PosterAtlasHandle } from '../utils/posterGenerator';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlate } from '../i18n/plateLocalization';
import { getLocalizedClusterField } from '../i18n/translations';

const DEFAULT_CLUSTER_MAP = new Map(STRAIN_CLUSTERS.map((c) => [c.id, c]));
const DEFAULT_PLATE_MAP = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

interface SporaViewportProps {
  clusters: StrainCluster[];
  plates: ArchivePlate[];
  layoutMode: LayoutMode;
  renderStyle: RenderStyle;
  activeYear: number;
  selectedClusterId: string | null;
  onSelectCluster: (clusterId: string | null) => void;
  onSelectPlate: (plate: ArchivePlate) => void;
  resetSignal: number;
  showLabels: boolean;
}

interface HoveredTileInfo {
  plate: ArchivePlate;
  cluster: StrainCluster;
  x: number;
  y: number;
}

interface MosaicCardSeed {
  dir: THREE.Vector3;
  radialFactor: number;
  orbitSpeed: number;
  bobPhase: number;
  tiltPhase: number;
  baseScale: number;
}

interface ClusterRig {
  cluster: StrainCluster;
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshPhysicalMaterial;
  capsidMesh: THREE.InstancedMesh;
  maxCapsidCount: number;
  sporeMesh: THREE.InstancedMesh;
  mosaicMesh: THREE.InstancedMesh;
  maxMosaicCount: number;
  mosaicSeeds: MosaicCardSeed[];
  proxyMesh: THREE.Mesh;
  sporeSeeds: Array<{
    dir: THREE.Vector3;
    baseDist: number;
    phase: number;
    speed: number;
    scale: number;
  }>;
  currentPos: THREE.Vector3;
  targetPos: THREE.Vector3;
  currentScale: number;
  spinSpeed: number;
}

interface FilamentEdge {
  sourceIdx: number;
  targetIdx: number;
  sourceId: string;
  targetId: string;
  strands: Array<{
    line: THREE.Line;
    material: THREE.LineBasicMaterial;
    offsetSeed: THREE.Vector3;
    arcLift: number;
  }>;
  pulseMesh: THREE.Mesh;
  pulseMat: THREE.MeshBasicMaterial;
  pulsePhase: number;
  pulseSpeed: number;
}

// Reusable module-scope math helpers (zero per-frame GC)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vNormal = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _quat2 = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _proj = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function getOverviewCameraZ(width: number, height: number): number {
  const aspect = width / Math.max(1, height);
  return aspect < 1 ? Math.min(26, 16.5 / Math.max(0.62, aspect * 0.94)) : 16.5;
}

function deterministicRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const SporaViewport: React.FC<SporaViewportProps> = ({
  clusters,
  plates,
  layoutMode,
  renderStyle,
  activeYear,
  selectedClusterId,
  onSelectCluster,
  onSelectPlate,
  resetSignal,
  showLabels,
}) => {
  const { locale, t } = useLanguage();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [contextLost, setContextLost] = useState(false);
  const [hoveredClusterId, setHoveredClusterId] = useState<string | null>(null);
  const [hoveredTile, setHoveredTile] = useState<HoveredTileInfo | null>(null);

  // Refs synced from React props so WebGL never tears down on UI updates
  const clustersRef = useRef<StrainCluster[]>(clusters);
  const platesRef = useRef<ArchivePlate[]>(plates);
  const layoutModeRef = useRef<LayoutMode>(layoutMode);
  const renderStyleRef = useRef<RenderStyle>(renderStyle);
  const activeYearRef = useRef<number>(activeYear);
  const selectedIdRef = useRef<string | null>(selectedClusterId);
  const hoveredIdRef = useRef<string | null>(null);
  const hoveredTileKeyRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelectCluster);
  const onSelectPlateRef = useRef(onSelectPlate);
  const showLabelsRef = useRef(showLabels);

  const atlasHandleRef = useRef<PosterAtlasHandle | null>(null);
  const rebuildGraphRef = useRef<((nextClusters: StrainCluster[]) => void) | null>(null);
  const refreshMosaicTilesRef = useRef<(() => void) | null>(null);

  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(0, 0.5, 16.5),
    target: new THREE.Vector3(0, 0, 0),
  });

  // Structural fingerprint triggers 3D node/filament rebuild only when topology/geometry changes
  const topologyKey = useMemo(
    () =>
      clusters
        .map(
          (c) =>
            `${c.id}:${c.radius}:${c.positions.archive.join(',')}:${c.connections.join(',')}`
        )
        .join('|'),
    [clusters]
  );

  // Artwork image fingerprint triggers atlas texture refresh when curator updates art
  const artworkSignature = useMemo(() => {
    const imgs = Array.from(
      new Set(plates.map((p) => p.imagePath?.trim() || '').filter(Boolean))
    );
    return JSON.stringify(imgs);
  }, [plates]);

  useEffect(() => {
    clustersRef.current = clusters;
    platesRef.current = plates;
    if (rebuildGraphRef.current) {
      rebuildGraphRef.current(clusters);
    }
  }, [topologyKey, clusters]);

  useEffect(() => {
    platesRef.current = plates;
    if (!atlasHandleRef.current) return;
    const imgs = plates.map((p) => p.imagePath?.trim() || '').filter(Boolean);
    atlasHandleRef.current.updateAtlas(imgs);
    if (refreshMosaicTilesRef.current) {
      refreshMosaicTilesRef.current();
    }
  }, [artworkSignature, plates]);

  useEffect(() => {
    layoutModeRef.current = layoutMode;
  }, [layoutMode]);

  useEffect(() => {
    renderStyleRef.current = renderStyle;
  }, [renderStyle]);

  useEffect(() => {
    activeYearRef.current = activeYear;
  }, [activeYear]);

  useEffect(() => {
    selectedIdRef.current = selectedClusterId;
    if (selectedClusterId) {
      const targetCluster = clustersRef.current.find((c) => c.id === selectedClusterId);
      if (targetCluster) {
        const [x, y, z] = targetCluster.positions[layoutModeRef.current];
        cameraGoalRef.current.target.set(x + 0.65, y, z);
        cameraGoalRef.current.pos.set(
          x + 0.9,
          y + 0.45,
          z + Math.max(5.2, targetCluster.radius * 3.4)
        );
        cameraGoalRef.current.active = true;
      }
    }
  }, [selectedClusterId]);

  useEffect(() => {
    onSelectRef.current = onSelectCluster;
  }, [onSelectCluster]);

  useEffect(() => {
    onSelectPlateRef.current = onSelectPlate;
  }, [onSelectPlate]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
  }, [showLabels]);

  useEffect(() => {
    if (resetSignal > 0) {
      const container = mountRef.current;
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      cameraGoalRef.current.target.set(0, 0, 0);
      cameraGoalRef.current.pos.set(0, 0.6, getOverviewCameraZ(w, h));
      cameraGoalRef.current.active = true;
    }
  }, [resetSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const motionQuery =
      typeof window !== 'undefined'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReducedMotion = Boolean(motionQuery?.matches);
    const handleMotionChange = (ev: MediaQueryListEvent) => {
      prefersReducedMotion = ev.matches;
    };
    motionQuery?.addEventListener('change', handleMotionChange);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070709);
    scene.fog = new THREE.FogExp2(0x070709, 0.017);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    camera.position.set(0, 0.6, getOverviewCameraZ(width, height));

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored, false);

    // Studio environment reflection for metallic obsidian cores
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Balanced warm/cool 3-point studio lighting + crimson under-rim
    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.3);
    keyLight.position.set(9, 12, 11);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -12;
      keyLight.shadow.camera.right = 12;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const hemiFill = new THREE.HemisphereLight(0xcbd5e1, 0x26090c, 0.95);
    scene.add(hemiFill);

    const crimsonRim = new THREE.DirectionalLight(0xe11d48, 1.35);
    crimsonRim.position.set(-10, -8, -9);
    scene.add(crimsonRim);

    const backRim = new THREE.DirectionalLight(0xe2e8f0, 0.85);
    backRim.position.set(4, -5, -12);
    scene.add(backRim);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = true;
    controls.minDistance = 4.2;
    controls.maxDistance = 42;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;

    controls.addEventListener('start', () => {
      cameraGoalRef.current.active = false;
    });

    // Dynamic Artwork Atlas Texture (10x10 = 100 real-image slots)
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const initialImgs = plates.map((p) => p.imagePath?.trim() || '').filter(Boolean);
    const atlas = createArtworkAtlas(maxAniso, initialImgs);
    atlasHandleRef.current = atlas;

    // Shared geometries & materials
    const tileGeometry = new THREE.BoxGeometry(0.32, 0.42, 0.036);
    const mosaicCardGeo = new THREE.PlaneGeometry(0.28, 0.37);
    const sporeGeometry = new THREE.BoxGeometry(0.085, 0.11, 0.018);
    const coreGeometry = new THREE.IcosahedronGeometry(0.92, 2);
    // Keep proxy sphere slightly inside capsid tiles (0.985) so sphere tiles raycast first
    const proxyGeometry = new THREE.SphereGeometry(0.94, 16, 12);
    const pulseGeometry = new THREE.BoxGeometry(0.075, 0.075, 0.075);
    const streamGeometry = new THREE.OctahedronGeometry(0.048, 0);

    const proxyMaterial = new THREE.MeshBasicMaterial({
      visible: false,
    });

    const createCapsidMaterial = () => {
      const mat = new THREE.MeshStandardMaterial({
        map: atlas.texture,
        roughness: 0.82,
        metalness: 0.08,
        emissive: new THREE.Color(0x0b0a0c),
        emissiveIntensity: 0.25,
      });

      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            attribute vec2 aTileOffset;
            varying vec2 vTileOffset;`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            vTileOffset = aTileOffset;`
          );

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec2 vTileOffset;`
          )
          .replace(
            '#include <map_fragment>',
            `#ifdef USE_MAP
              vec2 atlasUv = (vMapUv / ${atlas.gridSize.toFixed(1)}) + vTileOffset;
              vec4 sampledDiffuseColor = texture2D( map, atlasUv );
              diffuseColor *= sampledDiffuseColor;
            #endif`
          );
      };
      return mat;
    };

    const createMosaicMaterial = () => {
      const mat = new THREE.MeshStandardMaterial({
        map: atlas.texture,
        side: THREE.DoubleSide,
        roughness: 0.62,
        metalness: 0.04,
        emissive: new THREE.Color(0x1b171b),
        emissiveIntensity: 0.5,
      });

      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            attribute vec2 aTileOffset;
            varying vec2 vTileOffset;`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            vTileOffset = aTileOffset;`
          );

        shader.fragmentShader = shader.fragmentShader
          .replace(
            '#include <common>',
            `#include <common>
            varying vec2 vTileOffset;`
          )
          .replace(
            '#include <map_fragment>',
            `#ifdef USE_MAP
              vec2 atlasUv = (vMapUv / ${atlas.gridSize.toFixed(1)}) + vTileOffset;
              vec4 sampledDiffuseColor = texture2D( map, atlasUv );
              float edgeX = min(vMapUv.x, 1.0 - vMapUv.x);
              float edgeY = min(vMapUv.y, 1.0 - vMapUv.y);
              float frameMask = 1.0 - smoothstep(0.022, 0.038, min(edgeX, edgeY));
              vec3 frameInk = vec3(0.92, 0.89, 0.83);
              sampledDiffuseColor.rgb = mix(sampledDiffuseColor.rgb, frameInk, frameMask * 0.85);
              diffuseColor *= sampledDiffuseColor;
            #endif`
          );
      };
      return mat;
    };

    const capsidMaterial = createCapsidMaterial();
    const mosaicMaterial = createMosaicMaterial();
    const sporeMaterial = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.55,
      metalness: 0.15,
      emissive: new THREE.Color(0x7f1d1d),
      emissiveIntensity: 0.45,
    });
    const streamMaterial = new THREE.MeshBasicMaterial({
      color: 0xfda4af,
      transparent: true,
      opacity: 0.82,
    });

    const clusterRoot = new THREE.Group();
    scene.add(clusterRoot);
    const filamentGroup = new THREE.Group();
    scene.add(filamentGroup);

    let rigs: ClusterRig[] = [];
    let clickableTargets: THREE.Object3D[] = [];
    let filamentEdges: FilamentEdge[] = [];
    let filamentStreamMesh: THREE.InstancedMesh | null = null;
    const SEGMENTS = 28;
    const STREAM_BEADS_PER_EDGE = 5;

    const assignClusterTilesForRig = (rig: ClusterRig) => {
      const illustratedPlates = platesRef.current.filter(
        (p) => p.clusterId === rig.cluster.id && Boolean(p.imagePath?.trim())
      );
      const count = Math.min(
        illustratedPlates.length,
        rig.maxCapsidCount,
        rig.maxMosaicCount
      );

      // Zero mockup tiles: hide tile meshes cleanly if a series has no digitized scans yet
      if (count === 0) {
        rig.capsidMesh.count = 0;
        rig.mosaicMesh.count = 0;
        rig.capsidMesh.userData.plateIds = [];
        rig.mosaicMesh.userData.plateIds = [];
        rig.mosaicSeeds = [];
        return;
      }

      rig.capsidMesh.count = count;
      rig.mosaicMesh.count = count;

      const rand = deterministicRand(rig.cluster.index * 7919 + 41);
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      const capsidScaleBoost =
        count <= 3 ? 1.85 : count <= 6 ? 1.6 : count <= 10 ? 1.42 : 1.25;
      const mosaicScaleBoost =
        count <= 3 ? 1.72 : count <= 6 ? 1.5 : count <= 10 ? 1.34 : 1.18;

      // 1. Bind & evenly distribute 1 Spatial sphere tile per unique illustrated plate
      const capsidAttr = rig.capsidMesh.geometry.getAttribute('aTileOffset') as
        | THREE.InstancedBufferAttribute
        | undefined;
      const capsidPlateIds: (string | null)[] = new Array(count).fill(null);

      for (let i = 0; i < count; i++) {
        const plate = illustratedPlates[i];
        capsidPlateIds[i] = plate.id;

        const yUnit =
          count === 1
            ? 0
            : count === 2
              ? i === 0
                ? 0.34
                : -0.34
              : 1 - ((i + 0.5) / count) * 2;
        const ringR = Math.sqrt(Math.max(0, 1 - yUnit * yUnit));
        const theta =
          count === 1
            ? rig.cluster.index * 0.9
            : count === 2
              ? i * Math.PI + rig.cluster.index * 0.7
              : goldenAngle * i + rig.cluster.index * 0.6;

        _vNormal.set(Math.cos(theta) * ringR, yUnit, Math.sin(theta) * ringR).normalize();
        const surfaceDist = rig.cluster.radius * (1.02 + (rand() - 0.5) * 0.04);
        _vA.copy(_vNormal).multiplyScalar(surfaceDist);

        _mat4.lookAt(_vA, _vB.copy(_vA).add(_vNormal), _vUp);
        _quat.setFromRotationMatrix(_mat4);

        const sW = (0.94 + rand() * 0.16) * capsidScaleBoost;
        const sH = (0.94 + rand() * 0.16) * capsidScaleBoost;
        _scale.set(sW * (rig.cluster.radius / 1.55), sH * (rig.cluster.radius / 1.55), 1);
        _mat4.compose(_vA, _quat, _scale);
        rig.capsidMesh.setMatrixAt(i, _mat4);

        const lum = 0.9 + rand() * 0.12;
        _color.setRGB(lum, lum * 0.99, lum * 0.97);
        rig.capsidMesh.setColorAt(i, _color);

        if (capsidAttr) {
          const imgCells = atlas.getCellsForSource(plate.imagePath!);
          const cellId = imgCells.length > 0 ? imgCells[0] : 0;
          const col = cellId % atlas.gridSize;
          const row = Math.floor(cellId / atlas.gridSize);
          capsidAttr.setXY(i, col / atlas.gridSize, 1 - (row + 1) / atlas.gridSize);
        }
      }
      rig.capsidMesh.instanceMatrix.needsUpdate = true;
      if (rig.capsidMesh.instanceColor) rig.capsidMesh.instanceColor.needsUpdate = true;
      if (capsidAttr) capsidAttr.needsUpdate = true;
      rig.capsidMesh.computeBoundingSphere();
      rig.capsidMesh.userData.plateIds = capsidPlateIds;

      // 2. Bind & evenly distribute 1 floating Photo-Mosaic card per unique illustrated plate
      const mosaicAttr = rig.mosaicMesh.geometry.getAttribute('aTileOffset') as
        | THREE.InstancedBufferAttribute
        | undefined;
      const mosaicPlateIds: (string | null)[] = new Array(count).fill(null);
      const nextMosaicSeeds: MosaicCardSeed[] = [];

      for (let m = 0; m < count; m++) {
        const plate = illustratedPlates[m];
        mosaicPlateIds[m] = plate.id;

        const yUnit =
          count === 1
            ? 0
            : count === 2
              ? m === 0
                ? 0.28
                : -0.28
              : 1 - ((m + 0.5) / count) * 2;
        const ringR = Math.sqrt(Math.max(0, 1 - yUnit * yUnit));
        const theta =
          count === 1
            ? rig.cluster.index * 0.85
            : count === 2
              ? m * Math.PI + rig.cluster.index * 0.65
              : goldenAngle * m + (rand() - 0.5) * 0.35;
        const dir = new THREE.Vector3(
          Math.cos(theta) * ringR,
          yUnit * 0.78,
          Math.sin(theta) * ringR
        ).normalize();

        const layerBand = m % 3;
        const radialFactor =
          count <= 3
            ? 0.92 + rand() * 0.36
            : layerBand === 0
              ? 0.88 + rand() * 0.32
              : layerBand === 1
                ? 1.24 + rand() * 0.36
                : 1.58 + rand() * 0.38;

        nextMosaicSeeds.push({
          dir,
          radialFactor,
          orbitSpeed: (rig.cluster.index % 2 === 0 ? 1 : -1) * (0.045 + rand() * 0.055),
          bobPhase: rand() * Math.PI * 2,
          tiltPhase: rand() * Math.PI * 2,
          baseScale: mosaicScaleBoost * (0.94 + rand() * 0.16),
        });

        const lum = 0.94 + rand() * 0.08;
        _color.setRGB(lum, lum * 0.99, lum * 0.97);
        rig.mosaicMesh.setColorAt(m, _color);

        if (mosaicAttr) {
          const imgCells = atlas.getCellsForSource(plate.imagePath!);
          const cellId = imgCells.length > 0 ? imgCells[0] : 0;
          const col = cellId % atlas.gridSize;
          const row = Math.floor(cellId / atlas.gridSize);
          mosaicAttr.setXY(m, col / atlas.gridSize, 1 - (row + 1) / atlas.gridSize);
        }
      }
      rig.mosaicSeeds = nextMosaicSeeds;
      if (rig.mosaicMesh.instanceColor) rig.mosaicMesh.instanceColor.needsUpdate = true;
      if (mosaicAttr) mosaicAttr.needsUpdate = true;
      rig.mosaicMesh.userData.plateIds = mosaicPlateIds;
    };

    const clearSceneGraph = () => {
      rigs.forEach((rig) => {
        rig.coreMat.dispose();
        rig.capsidMesh.geometry.dispose();
        rig.capsidMesh.dispose();
        rig.mosaicMesh.geometry.dispose();
        rig.mosaicMesh.dispose();
        rig.sporeMesh.dispose();
        clusterRoot.remove(rig.group);
      });
      filamentEdges.forEach((edge) => {
        edge.strands.forEach((s) => {
          s.line.geometry.dispose();
          s.material.dispose();
          filamentGroup.remove(s.line);
        });
        edge.pulseMat.dispose();
        filamentGroup.remove(edge.pulseMesh);
      });
      if (filamentStreamMesh) {
        filamentGroup.remove(filamentStreamMesh);
        filamentStreamMesh.dispose();
        filamentStreamMesh = null;
      }
      rigs = [];
      clickableTargets = [];
      filamentEdges = [];
    };

    const buildSceneGraph = (nextClusters: StrainCluster[]) => {
      // Preserve smooth visual position if a cluster already existed
      const prevPositions = new Map<string, THREE.Vector3>();
      rigs.forEach((r) => prevPositions.set(r.cluster.id, r.currentPos.clone()));

      clearSceneGraph();

      nextClusters.forEach((cluster, cIdx) => {
        const rand = deterministicRand(cluster.index * 7919 + 41);
        const group = new THREE.Group();
        const [ix, iy, iz] = cluster.positions[layoutModeRef.current];
        const startPos = prevPositions.get(cluster.id) ?? new THREE.Vector3(ix, iy, iz);
        group.position.copy(startPos);

        const coreMat = new THREE.MeshPhysicalMaterial({
          color: 0x0d0d11,
          roughness: 0.26,
          metalness: 0.78,
          clearcoat: 0.45,
          emissive: new THREE.Color(0x28070c),
          emissiveIntensity: 0.35,
        });
        const coreMesh = new THREE.Mesh(coreGeometry, coreMat);
        coreMesh.scale.setScalar(cluster.radius * 0.97);
        coreMesh.layers.enable(1);
        coreMesh.userData.clusterId = cluster.id;
        coreMesh.userData.meshKind = 'core';
        group.add(coreMesh);
        clickableTargets.push(coreMesh);

        const clusterIllustratedCount = platesRef.current.filter(
          (p) => p.clusterId === cluster.id && Boolean(p.imagePath?.trim())
        ).length;
        const tileCount = Math.max(clusterIllustratedCount + 24, 48);
        const tileGeoClone = tileGeometry.clone();
        const tileOffsets = new Float32Array(tileCount * 2);

        const capsidMesh = new THREE.InstancedMesh(tileGeoClone, capsidMaterial, tileCount);
        capsidMesh.frustumCulled = false;
        capsidMesh.layers.enable(1);
        capsidMesh.userData.clusterId = cluster.id;
        capsidMesh.userData.meshKind = 'capsid';
        capsidMesh.boundingSphere = new THREE.Sphere(
          new THREE.Vector3(0, 0, 0),
          cluster.radius * 1.8
        );

        tileGeoClone.setAttribute('aTileOffset', new THREE.InstancedBufferAttribute(tileOffsets, 2));
        group.add(capsidMesh);
        clickableTargets.push(capsidMesh);

        const sporeCount = 26;
        const sporeMesh = new THREE.InstancedMesh(sporeGeometry, sporeMaterial, sporeCount);
        sporeMesh.frustumCulled = false;
        const sporeSeeds: ClusterRig['sporeSeeds'] = [];

        for (let s = 0; s < sporeCount; s++) {
          const u = rand() * 2 - 1;
          const phi = rand() * Math.PI * 2;
          const r = Math.sqrt(Math.max(0, 1 - u * u));
          const dir = new THREE.Vector3(Math.cos(phi) * r, u, Math.sin(phi) * r).normalize();
          const baseDist = cluster.radius * (1.16 + rand() * 0.42);
          const phase = rand() * Math.PI * 2;
          const speed = 0.55 + rand() * 0.85;
          const scale = 0.65 + rand() * 0.85;
          sporeSeeds.push({ dir, baseDist, phase, speed, scale });

          const roll = rand();
          if (roll < 0.58) {
            _color.setHex(0xdc2626);
          } else if (roll < 0.84) {
            _color.setHex(0xf87171);
          } else {
            _color.setHex(0xe7e2d5);
          }
          sporeMesh.setColorAt(s, _color);
        }
        if (sporeMesh.instanceColor) sporeMesh.instanceColor.needsUpdate = true;
        group.add(sporeMesh);

        const mosaicCount = tileCount;
        const mosaicGeoClone = mosaicCardGeo.clone();
        const mosaicOffsets = new Float32Array(mosaicCount * 2);
        mosaicGeoClone.setAttribute(
          'aTileOffset',
          new THREE.InstancedBufferAttribute(mosaicOffsets, 2)
        );
        const mosaicMesh = new THREE.InstancedMesh(mosaicGeoClone, mosaicMaterial, mosaicCount);
        mosaicMesh.frustumCulled = false;
        mosaicMesh.visible = false;
        mosaicMesh.layers.enable(1);
        mosaicMesh.userData.clusterId = cluster.id;
        mosaicMesh.userData.meshKind = 'mosaic';
        mosaicMesh.boundingSphere = new THREE.Sphere(
          new THREE.Vector3(0, 0, 0),
          Math.max(4, cluster.radius * 4.5)
        );

        const mosaicSeeds: MosaicCardSeed[] = [];
        group.add(mosaicMesh);
        clickableTargets.push(mosaicMesh);

        const proxyMesh = new THREE.Mesh(proxyGeometry, proxyMaterial);
        proxyMesh.scale.setScalar(cluster.radius);
        proxyMesh.layers.set(1);
        proxyMesh.userData.clusterId = cluster.id;
        proxyMesh.userData.meshKind = 'proxy';
        group.add(proxyMesh);
        clickableTargets.push(proxyMesh);

        clusterRoot.add(group);

        const rig: ClusterRig = {
          cluster,
          group,
          coreMesh,
          coreMat,
          capsidMesh,
          maxCapsidCount: tileCount,
          sporeMesh,
          mosaicMesh,
          maxMosaicCount: mosaicCount,
          mosaicSeeds,
          proxyMesh,
          sporeSeeds,
          currentPos: startPos,
          targetPos: new THREE.Vector3(ix, iy, iz),
          currentScale: 1,
          spinSpeed: (cIdx % 2 === 0 ? 1 : -1) * (0.07 + (cIdx % 4) * 0.02),
        };
        assignClusterTilesForRig(rig);
        rigs.push(rig);
      });

      const seenPairs = new Set<string>();
      nextClusters.forEach((src, srcIdx) => {
        src.connections.forEach((targetId) => {
          const tgtIdx = nextClusters.findIndex((c) => c.id === targetId);
          if (tgtIdx < 0 || tgtIdx === srcIdx) return;
          const pairKey = srcIdx < tgtIdx ? `${srcIdx}-${tgtIdx}` : `${tgtIdx}-${srcIdx}`;
          if (seenPairs.has(pairKey)) return;
          seenPairs.add(pairKey);

          const rand = deterministicRand((srcIdx + 1) * 131 + (tgtIdx + 1) * 977);
          const strandCount = 5;
          const strands: FilamentEdge['strands'] = [];

          for (let k = 0; k < strandCount; k++) {
            const positions = new Float32Array((SEGMENTS + 1) * 3);
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

            const hueTint = k === 0 ? 0xfb7185 : k < 3 ? 0xdc2626 : 0x991b1b;
            const mat = new THREE.LineBasicMaterial({
              color: hueTint,
              transparent: true,
              opacity: k === 0 ? 0.42 : 0.24,
              depthWrite: false,
            });
            const line = new THREE.Line(geo, mat);
            line.frustumCulled = false;
            filamentGroup.add(line);

            strands.push({
              line,
              material: mat,
              offsetSeed: new THREE.Vector3(
                (rand() - 0.5) * 2.2,
                (rand() - 0.5) * 2.2,
                (rand() - 0.5) * 2.2
              ),
              arcLift: (rand() - 0.5) * 2.4,
            });
          }

          const pulseMat = new THREE.MeshBasicMaterial({
            color: 0xfca5a5,
            transparent: true,
            opacity: 0.78,
          });
          const pulseMesh = new THREE.Mesh(pulseGeometry, pulseMat);
          filamentGroup.add(pulseMesh);

          filamentEdges.push({
            sourceIdx: srcIdx,
            targetIdx: tgtIdx,
            sourceId: src.id,
            targetId,
            strands,
            pulseMesh,
            pulseMat,
            pulsePhase: rand(),
            pulseSpeed: 0.14 + rand() * 0.16,
          });
        });
      });

      if (filamentEdges.length > 0) {
        filamentStreamMesh = new THREE.InstancedMesh(
          streamGeometry,
          streamMaterial,
          filamentEdges.length * STREAM_BEADS_PER_EDGE
        );
        filamentStreamMesh.frustumCulled = false;
        filamentStreamMesh.visible = false;
        filamentGroup.add(filamentStreamMesh);
      }
    };

    buildSceneGraph(clustersRef.current);
    rebuildGraphRef.current = buildSceneGraph;
    refreshMosaicTilesRef.current = () => {
      const needsCapacityGrowth = rigs.some((rig) => {
        const illustratedCount = platesRef.current.filter(
          (p) => p.clusterId === rig.cluster.id && Boolean(p.imagePath?.trim())
        ).length;
        return illustratedCount > rig.maxCapsidCount || illustratedCount > rig.maxMosaicCount;
      });
      if (needsCapacityGrowth) {
        buildSceneGraph(clustersRef.current);
        return;
      }
      rigs.forEach(assignClusterTilesForRig);
    };

    // Subtle deep-space dust motes for atmospheric spatial depth
    const dustCount = 260;
    const dustPositions = new Float32Array(dustCount * 3);
    const dustRand = deterministicRand(19980521);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (dustRand() - 0.5) * 34;
      dustPositions[i * 3 + 1] = (dustRand() - 0.5) * 26;
      dustPositions[i * 3 + 2] = (dustRand() - 0.5) * 28;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: 0xe11d48,
      size: 0.055,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // Helper to update quadratic filament curves cleanly without GC
    const updateFilamentGeometry = (edge: FilamentEdge, elapsed: number) => {
      const rigA = rigs[edge.sourceIdx];
      const rigB = rigs[edge.targetIdx];
      if (!rigA || !rigB) return;

      const p0 = rigA.currentPos;
      const p2 = rigB.currentPos;
      const activeFocus = selectedIdRef.current || hoveredIdRef.current;
      const isConnected =
        activeFocus !== null &&
        (edge.sourceId === activeFocus || edge.targetId === activeFocus);

      const pSrc = getClusterPersistenceAtYear(rigA.cluster, activeYearRef.current);
      const pTgt = getClusterPersistenceAtYear(rigB.cluster, activeYearRef.current);
      const edgeVitality = (pSrc + pTgt) * 0.5;

      edge.strands.forEach((strand, sIdx) => {
        const attr = strand.line.geometry.getAttribute('position') as THREE.BufferAttribute;
        _vMid.addVectors(p0, p2).multiplyScalar(0.5);
        _vMid.x += strand.offsetSeed.x + Math.sin(elapsed * 0.4 + sIdx + edge.sourceIdx) * 0.18;
        _vMid.y += strand.offsetSeed.y + strand.arcLift + Math.cos(elapsed * 0.35 + edge.targetIdx) * 0.16;
        _vMid.z += strand.offsetSeed.z;

        for (let i = 0; i <= SEGMENTS; i++) {
          const t = i / SEGMENTS;
          const inv = 1 - t;
          const x = inv * inv * p0.x + 2 * inv * t * _vMid.x + t * t * p2.x;
          const y = inv * inv * p0.y + 2 * inv * t * _vMid.y + t * t * p2.y;
          const z = inv * inv * p0.z + 2 * inv * t * _vMid.z + t * t * p2.z;
          attr.setXYZ(i, x, y, z);
        }
        attr.needsUpdate = true;

        const baseOp = sIdx === 0 ? 0.38 : 0.2;
        if (activeFocus) {
          strand.material.opacity = isConnected
            ? Math.min(0.88, (baseOp + 0.36) * (0.55 + edgeVitality * 0.55))
            : baseOp * 0.22;
        } else {
          strand.material.opacity = baseOp * (0.42 + edgeVitality * 0.72);
        }
      });

      const t = (edge.pulsePhase + elapsed * edge.pulseSpeed) % 1;
      const inv = 1 - t;
      const primary = edge.strands[0];
      _vMid.addVectors(p0, p2).multiplyScalar(0.5);
      _vMid.x += primary.offsetSeed.x + Math.sin(elapsed * 0.4 + edge.sourceIdx) * 0.18;
      _vMid.y += primary.offsetSeed.y + primary.arcLift + Math.cos(elapsed * 0.35 + edge.targetIdx) * 0.16;
      _vMid.z += primary.offsetSeed.z;

      edge.pulseMesh.position.set(
        inv * inv * p0.x + 2 * inv * t * _vMid.x + t * t * p2.x,
        inv * inv * p0.y + 2 * inv * t * _vMid.y + t * t * p2.y,
        inv * inv * p0.z + 2 * inv * t * _vMid.z + t * t * p2.z
      );
      edge.pulseMesh.rotation.set(elapsed, elapsed * 1.2, 0);
      edge.pulseMat.opacity = activeFocus
        ? isConnected
          ? 0.92
          : 0.08
        : 0.35 + edgeVitality * 0.5;
    };

    // Layer-1 raycasting
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastHoverCheck = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const pickHit = () => {
      raycaster.setFromCamera(pointerNdc, camera);
      const visibleTargets = clickableTargets.filter((obj) => obj.visible);
      const hits = raycaster.intersectObjects(visibleTargets, false);
      if (hits.length === 0) return null;

      // In Sphere mode, coreMesh is opaque obsidian; in Mosaic mode, coreMesh is hidden.
      const firstOpaqueCoreHit = hits.find((h) => h.object.userData.meshKind === 'core');

      // Prefer any visible artwork tile hit (capsid or mosaic) not hidden behind an opaque core.
      // Never let the invisible cluster proxyMesh block inner or far-side Mosaic cards.
      const tileHit = hits.find((h) => {
        const kind = h.object.userData.meshKind;
        if ((kind !== 'mosaic' && kind !== 'capsid') || h.instanceId === undefined) {
          return false;
        }
        if (firstOpaqueCoreHit && h.distance > firstOpaqueCoreHit.distance + 0.08) {
          return false;
        }
        return true;
      });

      const chosen = tileHit ?? hits[0];
      const clusterId = chosen.object.userData.clusterId as string;
      const plateIds = chosen.object.userData.plateIds as (string | null)[] | undefined;
      const plateId =
        plateIds && chosen.instanceId !== undefined
          ? plateIds[chosen.instanceId] ?? null
          : null;

      return { clusterId, plateId };
    };

    let activePointerId: number | null = null;

    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      activePointerId = e.pointerId;
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;

      updatePointer(e);
      const picked = pickHit();
      const nextId = picked?.clusterId ?? null;

      if (nextId !== hoveredIdRef.current) {
        hoveredIdRef.current = nextId;
        setHoveredClusterId(nextId);
        renderer.domElement.style.cursor = nextId ? 'pointer' : 'grab';
      }

      if (e.pointerType !== 'touch' && picked?.plateId) {
        const key = `${picked.plateId}@${Math.round(e.clientX / 8)},${Math.round(e.clientY / 8)}`;
        if (key !== hoveredTileKeyRef.current) {
          hoveredTileKeyRef.current = key;
          const plate = platesRef.current.find((p) => p.id === picked.plateId);
          const cluster = clustersRef.current.find((c) => c.id === picked.clusterId);
          if (plate && cluster) {
            setHoveredTile({
              plate,
              cluster,
              x: e.clientX,
              y: e.clientY,
            });
          } else {
            setHoveredTile(null);
          }
        }
      } else if (hoveredTileKeyRef.current !== null) {
        hoveredTileKeyRef.current = null;
        setHoveredTile(null);
      }
    };

    const onPointerLeave = () => {
      hoveredIdRef.current = null;
      hoveredTileKeyRef.current = null;
      setHoveredClusterId(null);
      setHoveredTile(null);
      renderer.domElement.style.cursor = 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!e.isPrimary) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      activePointerId = null;

      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 100) return;

      updatePointer(e);
      const picked = pickHit();
      if (!picked) return;

      hoveredTileKeyRef.current = null;
      setHoveredTile(null);

      if (picked.plateId) {
        const plate = platesRef.current.find((p) => p.id === picked.plateId);
        if (plate) {
          onSelectPlateRef.current(plate);
          return;
        }
      }
      onSelectRef.current(picked.clusterId);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let isDisposed = false;
    let styleBlend = renderStyleRef.current === 'particles' ? 1 : 0;

    const afterDraw = (cb: () => void) => {
      if (isDisposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (isDisposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const motionFactor = prefersReducedMotion ? 0.08 : 1;

      const targetBlend = renderStyleRef.current === 'particles' ? 1 : 0;
      if (prefersReducedMotion) {
        styleBlend = targetBlend;
      } else {
        styleBlend = THREE.MathUtils.damp(styleBlend, targetBlend, 5.4, delta);
        if (Math.abs(styleBlend - targetBlend) < 0.002) {
          styleBlend = targetBlend;
        }
      }
      const smoothBlend = styleBlend * styleBlend * (3 - 2 * styleBlend);

      if (cameraGoalRef.current.active) {
        if (prefersReducedMotion) {
          camera.position.copy(cameraGoalRef.current.pos);
          controls.target.copy(cameraGoalRef.current.target);
          cameraGoalRef.current.active = false;
        } else {
          const dampRate = 4.6;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraGoalRef.current.pos.x, dampRate, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraGoalRef.current.pos.y, dampRate, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraGoalRef.current.pos.z, dampRate, delta);

          controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraGoalRef.current.target.x, dampRate, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraGoalRef.current.target.y, dampRate, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraGoalRef.current.target.z, dampRate, delta);

          if (
            camera.position.distanceTo(cameraGoalRef.current.pos) < 0.04 &&
            controls.target.distanceTo(cameraGoalRef.current.target) < 0.04
          ) {
            cameraGoalRef.current.active = false;
          }
        }
      }

      controls.update();

      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      const mode = layoutModeRef.current;
      const year = activeYearRef.current;
      const activeFocus = selectedIdRef.current || hoveredIdRef.current;

      rigs.forEach((rig, idx) => {
        const liveCluster = clustersRef.current[idx] ?? rig.cluster;
        const [tx, ty, tz] = liveCluster.positions[mode];
        rig.targetPos.set(tx, ty, tz);

        const bobY = prefersReducedMotion
          ? 0
          : Math.sin(elapsed * 0.65 * motionFactor + idx * 1.1) * 0.14;
        if (prefersReducedMotion) {
          rig.currentPos.copy(rig.targetPos);
        } else {
          rig.currentPos.x = THREE.MathUtils.damp(rig.currentPos.x, rig.targetPos.x, 3.8, delta);
          rig.currentPos.y = THREE.MathUtils.damp(rig.currentPos.y, rig.targetPos.y + bobY, 3.8, delta);
          rig.currentPos.z = THREE.MathUtils.damp(rig.currentPos.z, rig.targetPos.z, 3.8, delta);
        }
        rig.group.position.copy(rig.currentPos);

        const persistence = getClusterPersistenceAtYear(liveCluster, year);
        const isSelected = selectedIdRef.current === liveCluster.id;
        const isHovered = hoveredIdRef.current === liveCluster.id;
        const targetScale = (0.64 + persistence * 0.44) * (isSelected ? 1.12 : isHovered ? 1.07 : 1.0);
        rig.currentScale = THREE.MathUtils.damp(rig.currentScale, targetScale, 5.2, delta);
        rig.group.scale.setScalar(rig.currentScale);

        rig.proxyMesh.scale.setScalar(liveCluster.radius * (1 + smoothBlend * 0.68));

        // 1. Spatial Specimen Sphere Rig (scales down cleanly into particle cloud)
        const showSpatial = smoothBlend < 0.985;
        rig.coreMesh.visible = showSpatial;
        rig.capsidMesh.visible = showSpatial && rig.capsidMesh.count > 0;
        rig.sporeMesh.visible = showSpatial;

        if (showSpatial) {
          const spatialScale = 1 - smoothBlend;
          rig.coreMesh.scale.setScalar(liveCluster.radius * 0.97 * spatialScale);
          rig.capsidMesh.scale.setScalar(spatialScale);
          rig.sporeMesh.scale.setScalar(spatialScale);

          rig.capsidMesh.rotation.y += delta * rig.spinSpeed * motionFactor;
          rig.capsidMesh.rotation.x = Math.sin(elapsed * 0.22 * motionFactor + idx) * 0.14;

          const targetEmissive = isSelected ? 1.25 : isHovered ? 0.9 : 0.22 + persistence * 0.35;
          rig.coreMat.emissiveIntensity = THREE.MathUtils.damp(
            rig.coreMat.emissiveIntensity,
            targetEmissive,
            6,
            delta
          );

          for (let s = 0; s < rig.sporeSeeds.length; s++) {
            const seed = rig.sporeSeeds[s];
            const breathe =
              Math.sin(elapsed * seed.speed * motionFactor + seed.phase) *
              (0.14 + persistence * 0.14);
            const dist = seed.baseDist + breathe + (isSelected || isHovered ? 0.16 : 0);
            _vC.copy(seed.dir).multiplyScalar(dist);
            _euler.set(
              elapsed * 0.4 * seed.speed * motionFactor + seed.phase,
              elapsed * 0.55 * seed.speed * motionFactor,
              seed.phase
            );
            _quat.setFromEuler(_euler);
            _scale.setScalar(seed.scale * (0.7 + persistence * 0.45));
            _mat4.compose(_vC, _quat, _scale);
            rig.sporeMesh.setMatrixAt(s, _mat4);
          }
          rig.sporeMesh.instanceMatrix.needsUpdate = true;
        }

        // 2. Crisp Floating Photo-Mosaic Card Cloud
        const showMosaic = smoothBlend > 0.015 && rig.mosaicMesh.count > 0;
        rig.mosaicMesh.visible = showMosaic;
        if (showMosaic) {
          const yearSpread = 1.24 - persistence * 0.26;
          const focusBoost = isSelected ? 1.16 : isHovered ? 1.1 : 1.0;
          const cardScaleFactor =
            (0.18 + 0.82 * smoothBlend) * (0.82 + persistence * 0.34) * focusBoost;
          const baseSphereDist = liveCluster.radius * 0.92;

          for (let m = 0; m < rig.mosaicMesh.count; m++) {
            const seed = rig.mosaicSeeds[m];
            if (!seed) continue;
            const cloudDist = liveCluster.radius * seed.radialFactor * yearSpread;
            const radialDist = THREE.MathUtils.lerp(baseSphereDist, cloudDist, smoothBlend);

            const swirl = elapsed * seed.orbitSpeed * motionFactor;
            const cosS = Math.cos(swirl);
            const sinS = Math.sin(swirl);
            const rx = seed.dir.x * cosS - seed.dir.z * sinS;
            const rz = seed.dir.x * sinS + seed.dir.z * cosS;
            const floatY = prefersReducedMotion
              ? 0
              : Math.sin(elapsed * 0.68 * motionFactor + seed.bobPhase) * 0.11 * smoothBlend;

            _vA.set(rx * radialDist, seed.dir.y * radialDist + floatY, rz * radialDist);

            _quat.copy(camera.quaternion);
            if (!prefersReducedMotion) {
              _euler.set(
                Math.sin(elapsed * 0.48 * motionFactor + seed.tiltPhase) * 0.14 * smoothBlend,
                Math.cos(elapsed * 0.38 * motionFactor + seed.bobPhase) * 0.18 * smoothBlend,
                Math.sin(seed.tiltPhase) * 0.07 * smoothBlend
              );
              _quat2.setFromEuler(_euler);
              _quat.multiply(_quat2);
            }

            _scale.setScalar(seed.baseScale * cardScaleFactor);
            _mat4.compose(_vA, _quat, _scale);
            rig.mosaicMesh.setMatrixAt(m, _mat4);
          }
          rig.mosaicMesh.instanceMatrix.needsUpdate = true;
        }

        const labelEl = labelRefs.current[idx];
        if (labelEl) {
          if (!showLabelsRef.current) {
            labelEl.style.opacity = '0';
            labelEl.style.pointerEvents = 'none';
          } else {
            _proj.copy(rig.currentPos);
            _proj.y += liveCluster.radius * rig.currentScale * (1.02 + smoothBlend * 0.35);
            _proj.x += liveCluster.radius * rig.currentScale * 0.52;
            _proj.project(camera);

            const isInFront = _proj.z < 1 && _proj.z > -1;
            const sx = (_proj.x * 0.5 + 0.5) * w;
            const sy = (-_proj.y * 0.5 + 0.5) * h;

            if (!isInFront || sx < -120 || sx > w + 120 || sy < -60 || sy > h + 60) {
              labelEl.style.opacity = '0';
              labelEl.style.pointerEvents = 'none';
            } else {
              const isRelated =
                activeFocus !== null &&
                (liveCluster.id === activeFocus ||
                  liveCluster.connections.includes(activeFocus));
              const opacity = activeFocus
                ? isSelected || isHovered
                  ? 1
                  : isRelated
                    ? 0.86
                    : 0.3
                : 0.56 + persistence * 0.38;

              labelEl.style.opacity = opacity.toFixed(3);
              labelEl.style.pointerEvents = 'auto';
              labelEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
            }
          }
        }
      });

      for (let i = 0; i < filamentEdges.length; i++) {
        updateFilamentGeometry(filamentEdges[i], elapsed * motionFactor);
      }

      if (filamentStreamMesh) {
        const showStream = smoothBlend > 0.04;
        filamentStreamMesh.visible = showStream;
        if (showStream) {
          streamMaterial.opacity = 0.86 * smoothBlend;
          let streamIdx = 0;
          for (let eIdx = 0; eIdx < filamentEdges.length; eIdx++) {
            const edge = filamentEdges[eIdx];
            const rigA = rigs[edge.sourceIdx];
            const rigB = rigs[edge.targetIdx];
            if (!rigA || !rigB) {
              streamIdx += STREAM_BEADS_PER_EDGE;
              continue;
            }
            const p0 = rigA.currentPos;
            const p2 = rigB.currentPos;
            const activeDim =
              activeFocus !== null &&
              edge.sourceId !== activeFocus &&
              edge.targetId !== activeFocus;

            for (let b = 0; b < STREAM_BEADS_PER_EDGE; b++) {
              const strand = edge.strands[b % edge.strands.length];
              _vMid.addVectors(p0, p2).multiplyScalar(0.5);
              _vMid.x +=
                strand.offsetSeed.x +
                Math.sin(elapsed * 0.4 * motionFactor + b + edge.sourceIdx) * 0.18;
              _vMid.y +=
                strand.offsetSeed.y +
                strand.arcLift +
                Math.cos(elapsed * 0.35 * motionFactor + edge.targetIdx) * 0.16;
              _vMid.z += strand.offsetSeed.z;

              const dir = b % 2 === 0 ? 1 : -1;
              const rawT =
                (edge.pulsePhase + b / STREAM_BEADS_PER_EDGE + elapsed * edge.pulseSpeed * 1.35 * dir * motionFactor) %
                1;
              const tParam = rawT < 0 ? rawT + 1 : rawT;
              const inv = 1 - tParam;

              _vB.set(
                inv * inv * p0.x + 2 * inv * tParam * _vMid.x + tParam * tParam * p2.x,
                inv * inv * p0.y + 2 * inv * tParam * _vMid.y + tParam * tParam * p2.y,
                inv * inv * p0.z + 2 * inv * tParam * _vMid.z + tParam * tParam * p2.z
              );
              _euler.set(elapsed + b, elapsed * 1.3, b * 0.7);
              _quat.setFromEuler(_euler);
              const beadScale =
                smoothBlend * (activeDim ? 0.35 : 0.85 + Math.sin(tParam * Math.PI) * 0.45);
              _scale.setScalar(beadScale);
              _mat4.compose(_vB, _quat, _scale);
              filamentStreamMesh.setMatrixAt(streamIdx, _mat4);
              streamIdx += 1;
            }
          }
          filamentStreamMesh.instanceMatrix.needsUpdate = true;
        }
      }

      dustPoints.rotation.y = elapsed * 0.014 * motionFactor;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      isDisposed = true;
      rebuildGraphRef.current = null;
      refreshMosaicTilesRef.current = null;
      atlasHandleRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      motionQuery?.removeEventListener('change', handleMotionChange);
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      atlas.dispose();
      envTex.dispose();
      tileGeometry.dispose();
      mosaicCardGeo.dispose();
      sporeGeometry.dispose();
      coreGeometry.dispose();
      proxyGeometry.dispose();
      pulseGeometry.dispose();
      streamGeometry.dispose();
      capsidMaterial.dispose();
      mosaicMaterial.dispose();
      sporeMaterial.dispose();
      streamMaterial.dispose();
      proxyMaterial.dispose();
      dustGeo.dispose();
      dustMat.dispose();

      clearSceneGraph();

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#070709]">
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="spora-canvas-mount w-full h-full" />

      {/* Projected 3D Spatial Taxonomy Annotations (archive: vs machine:) */}
      <div
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
        aria-label={t.viewport.clusterLabelsAria}
      >
        {clusters.map((cluster, idx) => {
          const isSelected = selectedClusterId === cluster.id;
          const isHovered = hoveredClusterId === cluster.id;
          const locC = getLocalizedClusterField(
            cluster,
            DEFAULT_CLUSTER_MAP.get(cluster.id),
            locale
          );
          return (
            <button
              key={cluster.id}
              ref={(el) => {
                labelRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => onSelectCluster(cluster.id)}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                opacity: 0,
                willChange: 'transform, opacity',
              }}
              className="group text-left font-mono transition-colors focus-visible:outline-2 focus-visible:outline-[#dc2626] min-h-[36px] sm:min-h-0 px-2 py-1"
            >
              <span
                className={`block text-[9px] sm:text-[10px] leading-tight tracking-wide whitespace-nowrap ${
                  isSelected || isHovered ? 'text-[#f87171]' : 'text-[#c4c1b8]'
                }`}
              >
                {t.viewport.machinePrefix} {locC.machineLabel}
              </span>
              <span
                className={`block text-[10px] sm:text-[11px] leading-tight font-medium tracking-wider whitespace-nowrap ${
                  isSelected || isHovered ? 'text-[#f2f0eb]' : 'text-[#e4e1d8]'
                }`}
              >
                {t.viewport.archivePrefix} {locC.archiveLabel} ·{' '}
                <span className="tabular-nums">{cluster.sheetCount}</span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Hovered Tile Data Preview HUD */}
      {hoveredTile && (() => {
        const locTilePlate = getLocalizedPlate(
          hoveredTile.plate,
          DEFAULT_PLATE_MAP.get(hoveredTile.plate.id),
          locale
        );
        const locTileCluster = getLocalizedClusterField(
          hoveredTile.cluster,
          DEFAULT_CLUSTER_MAP.get(hoveredTile.cluster.id),
          locale
        );
        return (
          <div
            className="pointer-events-none fixed z-20 max-w-[270px] bg-[#0c0c11]/95 border border-white/20 px-3 py-2 shadow-2xl"
            style={{
              left: `${Math.min(
                typeof window !== 'undefined' ? window.innerWidth - 286 : hoveredTile.x + 14,
                Math.max(12, hoveredTile.x + 14)
              )}px`,
              top: `${Math.min(
                typeof window !== 'undefined' ? window.innerHeight - 135 : hoveredTile.y + 14,
                Math.max(12, hoveredTile.y + 14)
              )}px`,
            }}
          >
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-wider text-[#f87171]">
              <span className="truncate">{hoveredTile.plate.catalogCode}</span>
              <span className="text-[#c4c1b8] shrink-0 tabular-nums">
                {hoveredTile.plate.year || hoveredTile.plate.month
                  ? formatPlateEdtfDate(hoveredTile.plate)
                  : t.viewport.undatedShort}
              </span>
            </div>
            <div className="mt-1 font-display text-sm font-bold leading-snug text-[#f2f0eb] line-clamp-2">
              {locTilePlate.title}
            </div>
            {locTilePlate.sloganPrimary && (
              <div className="mt-0.5 text-[11px] text-[#d4d1c8] truncate">
                {locTilePlate.sloganPrimary}
              </div>
            )}
            <div className="mt-1.5 pt-1 border-t border-white/10 flex items-center justify-between gap-2 font-mono text-[10px] text-[#9b98a1]">
              <span className="truncate">{locTileCluster.archiveLabel}</span>
              <span className="text-[#f87171] shrink-0">{t.viewport.clickTileHint}</span>
            </div>
          </div>
        );
      })()}

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#070709] p-8 text-center">
          <div className="max-w-md border border-white/15 bg-[#0e0e13] p-6">
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#f2f0eb]">
              {t.viewport.contextLostTitle}
            </h2>
            <p className="mt-2 text-sm text-[#a1a1aa]">
              {t.viewport.contextLostBody}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
