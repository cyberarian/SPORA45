import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Compass,
  ExternalLink,
  Eye,
  Maximize2,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Share2,
  X,
} from 'lucide-react';
import {
  ARCHIVE_PLATES,
  ArchivePlate,
  ArchiveProfile,
  STRAIN_CLUSTERS,
  StrainCluster,
  formatPlatePublishDate,
  getSafeExternalUrl,
} from '../data/reformasiArchive';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedPlate } from '../i18n/plateLocalization';
import { getLocalizedClusterField } from '../i18n/translations';
import { NativeDialog } from './NativeDialog';
import { PlateVisual } from './ProceduralPlateArtwork';
import type { CalendarSelectionFocus } from './CalendarModal';

const DEFAULT_CLUSTER_MAP = new Map(STRAIN_CLUSTERS.map((c) => [c.id, c]));
const DEFAULT_PLATE_MAP = new Map(ARCHIVE_PLATES.map((p) => [p.id, p]));

export type GraphNodeKind = 'cluster' | 'plate' | 'collective' | 'city' | 'date';
export type GraphEdgeKind = 'filament' | 'belongsTo' | 'createdBy' | 'locatedIn' | 'publishedIn';

export interface GraphNode {
  id: string;
  kind: GraphNodeKind;
  label: string;
  sublabel?: string;
  x: number;
  y: number;
  radius: number;
  degree: number;
  cluster?: StrainCluster;
  plate?: ArchivePlate;
  dateFocus?: CalendarSelectionFocus;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: GraphEdgeKind;
}

interface KnowledgeGraphModalProps {
  open: boolean;
  profile: ArchiveProfile;
  clusters: StrainCluster[];
  plates: ArchivePlate[];
  initialFocusNodeId?: string | null;
  onClose: () => void;
  onSelectPlate: (plate: ArchivePlate) => void;
  onSelectCluster: (clusterId: string) => void;
  onOpenCalendarDate?: (focus: CalendarSelectionFocus) => void;
}

const NODE_COLORS: Record<GraphNodeKind, { fill: string; stroke: string; text: string }> = {
  cluster: { fill: '#dc2626', stroke: '#fca5a5', text: '#f2f0eb' },
  plate: { fill: '#f2f0eb', stroke: '#dc2626', text: '#f2f0eb' },
  collective: { fill: '#d97706', stroke: '#fde68a', text: '#fcd34d' },
  city: { fill: '#38bdf8', stroke: '#bae6fd', text: '#bae6fd' },
  date: { fill: '#a1a1aa', stroke: '#e4e4e7', text: '#d4d4d8' },
};

const EDGE_COLORS: Record<GraphEdgeKind, string> = {
  filament: '#ef4444',
  belongsTo: '#dc2626',
  createdBy: '#f59e0b',
  locatedIn: '#38bdf8',
  publishedIn: '#a1a1aa',
};

function normalizeEntityKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function buildGraphTopology(
  clusters: StrainCluster[],
  plates: ArchivePlate[],
  locale: 'en' | 'id',
  layers: {
    filament: boolean;
    plates: boolean;
    collectives: boolean;
    cities: boolean;
    dates: boolean;
  }
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodeMap = new Map<string, GraphNode>();
  const edgeMap = new Map<string, GraphEdge>();

  const addNode = (node: Omit<GraphNode, 'x' | 'y' | 'degree'>) => {
    if (!nodeMap.has(node.id)) {
      nodeMap.set(node.id, { ...node, x: 0, y: 0, degree: 0 });
    }
  };

  const addEdge = (source: string, target: string, kind: GraphEdgeKind) => {
    if (source === target || !nodeMap.has(source) || !nodeMap.has(target)) return;
    const key =
      kind === 'filament'
        ? `${kind}:${[source, target].sort().join('--')}`
        : `${kind}:${source}->${target}`;
    if (!edgeMap.has(key)) {
      edgeMap.set(key, { id: key, source, target, kind });
    }
  };

  // 1. Cluster nodes (always backbone)
  clusters.forEach((c) => {
    const locC = getLocalizedClusterField(c, DEFAULT_CLUSTER_MAP.get(c.id), locale);
    addNode({
      id: `cluster:${c.id}`,
      kind: 'cluster',
      label: locC.archiveLabel,
      sublabel: locC.archiveTitle,
      radius: 17,
      cluster: c,
    });
  });

  // 2. Series-to-Series filaments
  if (layers.filament) {
    clusters.forEach((c) => {
      c.connections.forEach((targetId) => {
        addEdge(`cluster:${c.id}`, `cluster:${targetId}`, 'filament');
      });
    });
  }

  // Cluster origin cities if cities enabled
  if (layers.cities) {
    clusters.forEach((c) => {
      const locC = getLocalizedClusterField(c, DEFAULT_CLUSTER_MAP.get(c.id), locale);
      const cityKey = normalizeEntityKey(locC.originCity);
      if (cityKey) {
        const cId = `city:${cityKey}`;
        addNode({
          id: cId,
          kind: 'city',
          label: locC.originCity,
          radius: 10,
        });
        addEdge(`cluster:${c.id}`, cId, 'locatedIn');
      }
    });
  }

  // 3. Artwork plates + Collective + City + Date nodes
  if (layers.plates) {
    plates.forEach((p) => {
      const locP = getLocalizedPlate(p, DEFAULT_PLATE_MAP.get(p.id), locale);
      const pNodeId = `plate:${p.id}`;
      addNode({
        id: pNodeId,
        kind: 'plate',
        label: p.catalogCode,
        sublabel: locP.title,
        radius: 9,
        plate: p,
      });
      addEdge(pNodeId, `cluster:${p.clusterId}`, 'belongsTo');

      if (layers.collectives) {
        const colKey = normalizeEntityKey(p.collective);
        if (colKey) {
          const colId = `collective:${colKey}`;
          addNode({
            id: colId,
            kind: 'collective',
            label: p.collective,
            radius: 10,
          });
          addEdge(pNodeId, colId, 'createdBy');
        }
      }

      if (layers.cities) {
        const cityKey = normalizeEntityKey(locP.city);
        if (cityKey) {
          const cityId = `city:${cityKey}`;
          addNode({
            id: cityId,
            kind: 'city',
            label: locP.city,
            radius: 10,
          });
          addEdge(pNodeId, cityId, 'locatedIn');
        }
      }

      if (layers.dates) {
        const hasY = typeof p.year === 'number' && Number.isInteger(p.year);
        const hasM =
          typeof p.month === 'number' && Number.isInteger(p.month) && p.month >= 1 && p.month <= 12;
        const dateKey =
          hasY && hasM
            ? `${p.year}-${p.month}`
            : hasY
              ? `${p.year}-none`
              : hasM
                ? `none-${p.month}`
                : 'undated';
        const dId = `date:${dateKey}`;
        addNode({
          id: dId,
          kind: 'date',
          label: formatPlatePublishDate({ year: p.year, month: p.month, dated: true }, locale, true),
          radius: 9,
          dateFocus: { year: p.year ?? null, month: p.month ?? null },
        });
        addEdge(pNodeId, dId, 'publishedIn');
      }
    });
  }

  const nodes = Array.from(nodeMap.values());
  const edges = Array.from(edgeMap.values());

  // Compute node degree for sizing
  const deg = new Map<string, number>();
  edges.forEach((e) => {
    deg.set(e.source, (deg.get(e.source) ?? 0) + 1);
    deg.set(e.target, (deg.get(e.target) ?? 0) + 1);
  });
  nodes.forEach((n) => {
    n.degree = deg.get(n.id) ?? 0;
    if (n.kind === 'collective' || n.kind === 'city' || n.kind === 'date') {
      n.radius = Math.min(16, 8 + Math.sqrt(n.degree) * 2.2);
    } else if (n.kind === 'cluster') {
      n.radius = Math.min(24, 15 + Math.sqrt(n.degree) * 1.6);
    }
  });

  // Deterministic initial placement by kind + spring-force refinement
  const clusterRingR = Math.max(170, clusters.length * 24);
  const outerEntities = nodes.filter(
    (n) => n.kind === 'collective' || n.kind === 'city' || n.kind === 'date'
  );
  const outerRingR = clusterRingR + 210;

  let cIdx = 0;
  nodes.forEach((n) => {
    if (n.kind === 'cluster') {
      const angle = (cIdx / Math.max(1, clusters.length)) * Math.PI * 2 - Math.PI / 2;
      n.x = Math.cos(angle) * clusterRingR;
      n.y = Math.sin(angle) * clusterRingR;
      cIdx += 1;
    }
  });

  // Place plates near their parent cluster
  const plateCountsByCluster = new Map<string, number>();
  nodes.forEach((n) => {
    if (n.kind === 'plate' && n.plate) {
      const parent = nodeMap.get(`cluster:${n.plate.clusterId}`);
      const seen = plateCountsByCluster.get(n.plate.clusterId) ?? 0;
      plateCountsByCluster.set(n.plate.clusterId, seen + 1);
      const baseAngle = parent ? Math.atan2(parent.y, parent.x) : 0;
      const spread = baseAngle + ((seen % 7) - 3) * 0.28 + Math.floor(seen / 7) * 0.14;
      const dist = 76 + (seen % 3) * 24;
      n.x = (parent?.x ?? 0) + Math.cos(spread) * dist;
      n.y = (parent?.y ?? 0) + Math.sin(spread) * dist;
    }
  });

  // Place shared entities on outer ring initially
  outerEntities.forEach((n, idx) => {
    const angle = (idx / Math.max(1, outerEntities.length)) * Math.PI * 2;
    n.x = Math.cos(angle) * outerRingR;
    n.y = Math.sin(angle) * outerRingR;
  });

  // Lightweight bounded deterministic force simulation (70 iterations)
  const N = nodes.length;
  const idxById = new Map<string, number>();
  nodes.forEach((n, i) => idxById.set(n.id, i));

  const fx = new Float64Array(N);
  const fy = new Float64Array(N);
  const iterations = N > 220 ? 35 : 70;

  for (let iter = 0; iter < iterations; iter++) {
    fx.fill(0);
    fy.fill(0);

    // Pairwise repulsion (capped cleanly for fast execution)
    for (let i = 0; i < N; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < N; j++) {
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy + 25;
        const minDist = (a.radius + b.radius) * 3.1;
        const rep = (minDist * minDist * 0.55) / d2;
        const dist = Math.sqrt(d2);
        const rx = (dx / dist) * rep * 45;
        const ry = (dy / dist) * rep * 45;
        fx[i] -= rx;
        fy[i] -= ry;
        fx[j] += rx;
        fy[j] += ry;
      }
    }

    // Edge springs
    for (const e of edges) {
      const si = idxById.get(e.source);
      const ti = idxById.get(e.target);
      if (si === undefined || ti === undefined) continue;
      const a = nodes[si];
      const b = nodes[ti];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const targetLen =
        e.kind === 'belongsTo' ? 95 : e.kind === 'filament' ? 230 : 145;
      const k = e.kind === 'belongsTo' ? 0.08 : 0.035;
      const force = (dist - targetLen) * k;
      const ax = (dx / dist) * force;
      const ay = (dy / dist) * force;
      fx[si] += ax;
      fy[si] += ay;
      fx[ti] -= ax;
      fy[ti] -= ay;
    }

    // Gentle centering gravity
    const step = 0.45 * (1 - iter / (iterations + 15));
    for (let i = 0; i < N; i++) {
      fx[i] -= nodes[i].x * 0.014;
      fy[i] -= nodes[i].y * 0.014;
      nodes[i].x += Math.max(-28, Math.min(28, fx[i] * step));
      nodes[i].y += Math.max(-28, Math.min(28, fy[i] * step));
    }
  }

  return { nodes, edges };
}

export const KnowledgeGraphModal: React.FC<KnowledgeGraphModalProps> = ({
  open,
  profile,
  clusters,
  plates,
  initialFocusNodeId,
  onClose,
  onSelectPlate,
  onSelectCluster,
  onOpenCalendarDate,
}) => {
  const { locale, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [layers, setLayers] = useState({
    filament: true,
    plates: true,
    collectives: true,
    cities: true,
    dates: true,
  });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [layoutSeed, setLayoutSeed] = useState(0);

  // Interactive pan/zoom & drag overrides
  const [pan, setPan] = useState({ x: 0, y: 0 });
     const [zoom, setZoom] = useState(1);
  const [draggedPositions, setDraggedPositions] = useState<
    Record<string, { x: number; y: number }>
  >({});

  const svgRef = useRef<SVGSVGElement | null>(null);
  const panDragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null
  );
  const nodeDragRef = useRef<{
    nodeId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const baseGraph = useMemo(() => {
    void layoutSeed;
    return buildGraphTopology(clusters, plates, locale, layers);
  }, [clusters, plates, locale, layers, layoutSeed]);

  const nodesWithOverrides = useMemo(
    () =>
      baseGraph.nodes.map((n) => {
        const override = draggedPositions[n.id];
        return override ? { ...n, x: override.x, y: override.y } : n;
      }),
    [baseGraph.nodes, draggedPositions]
  );

  const nodeById = useMemo(() => {
    const map = new Map<string, GraphNode>();
    nodesWithOverrides.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodesWithOverrides]);

  useEffect(() => {
    if (!open) return;
    if (initialFocusNodeId && nodeById.has(initialFocusNodeId)) {
      setSelectedNodeId(initialFocusNodeId);
    } else if (selectedNodeId && !nodeById.has(selectedNodeId)) {
      setSelectedNodeId(null);
    }
  }, [open, initialFocusNodeId, nodeById, selectedNodeId]);

  const activeFocusId = hoveredNodeId ?? selectedNodeId;

  const { neighborSet, connectedEdges } = useMemo(() => {
    const neighbors = new Set<string>();
    const activeEdges: GraphEdge[] = [];
    if (!activeFocusId) return { neighborSet: neighbors, connectedEdges: activeEdges };
    neighbors.add(activeFocusId);
    for (const e of baseGraph.edges) {
      if (e.source === activeFocusId) {
        neighbors.add(e.target);
        activeEdges.push(e);
      } else if (e.target === activeFocusId) {
        neighbors.add(e.source);
        activeEdges.push(e);
      }
    }
    return { neighborSet: neighbors, connectedEdges: activeEdges };
  }, [activeFocusId, baseGraph.edges]);

  // Selected node detail connections for Inspector
  const selectedNode = selectedNodeId ? nodeById.get(selectedNodeId) ?? null : null;
  const selectedConnections = useMemo(() => {
    if (!selectedNode) return [];
    const list: Array<{ node: GraphNode; kind: GraphEdgeKind }> = [];
    for (const e of baseGraph.edges) {
      if (e.source === selectedNode.id) {
        const target = nodeById.get(e.target);
        if (target) list.push({ node: target, kind: e.kind });
      } else if (e.target === selectedNode.id) {
        const source = nodeById.get(e.source);
        if (source) list.push({ node: source, kind: e.kind });
      }
    }
    return list.sort((a, b) => a.node.kind.localeCompare(b.node.kind) || a.node.label.localeCompare(b.node.label));
  }, [selectedNode, baseGraph.edges, nodeById]);

  // Search matches
  const searchMatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return nodesWithOverrides
      .filter(
        (n) =>
          n.label.toLowerCase().includes(q) ||
          (n.sublabel && n.sublabel.toLowerCase().includes(q))
      )
      .slice(0, 8);
  }, [search, nodesWithOverrides]);

  const resetView = useCallback(() => {
    setPan({ x: 0, y: 0 });
    setZoom(0.85);
  }, []);

  const focusNode = useCallback(
    (node: GraphNode) => {
      setSelectedNodeId(node.id);
      setPan({ x: -node.x * zoom, y: -node.y * zoom });
    },
    [zoom]
  );

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('[data-graph-node="true"]')) return;
    panDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (nodeDragRef.current) {
      const dx = (e.clientX - nodeDragRef.current.startX) / zoom;
      const dy = (e.clientY - nodeDragRef.current.startY) / zoom;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        nodeDragRef.current.moved = true;
      }
      const nextX = nodeDragRef.current.origX + dx;
      const nextY = nodeDragRef.current.origY + dy;
      const targetId = nodeDragRef.current.nodeId;
      setDraggedPositions((prev) => ({
        ...prev,
        [targetId]: { x: nextX, y: nextY },
      }));
      return;
    }

    if (panDragRef.current) {
      setPan({
        x: panDragRef.current.origX + (e.clientX - panDragRef.current.startX),
        y: panDragRef.current.origY + (e.clientY - panDragRef.current.startY),
      });
    }
  };

  const handleSvgPointerUp = () => {
    panDragRef.current = null;
    if (nodeDragRef.current) {
      const { nodeId, moved } = nodeDragRef.current;
      nodeDragRef.current = null;
      if (!moved) {
        setSelectedNodeId((prev) => (prev === nodeId ? null : nodeId));
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.9;
    setZoom((prev) => Math.max(0.32, Math.min(2.6, Number((prev * factor).toFixed(2)))));
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      ariaLabel={t.graph.ariaLabel(profile.siteTitle)}
      ariaLabelledBy="graph-dialog-title"
    >
      <div className="w-full max-w-7xl h-[94dvh] sm:h-[90dvh] bg-[#0c0c11] border border-white/15 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/10 flex items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <Share2 className="w-5 h-5 text-[#f87171] mt-1 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h1 id="graph-dialog-title" className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f2f0eb] leading-none">
                {t.graph.title(profile.siteTitle)}
              </h1>
              <p className="mt-1 font-mono text-xs text-[#9b98a1] tabular-nums">
                {t.graph.subtitle(nodesWithOverrides.length, baseGraph.edges.length)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.graph.closeAria}
            className="w-10 h-10 flex items-center justify-center border border-white/15 text-[#d4d1c8] hover:text-white hover:border-[#dc2626] transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Layer Controls + Search Jump Bar */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-white/10 bg-[#0f0f15] flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3">
          <div className="relative w-full sm:flex-1 sm:min-w-[220px] sm:max-w-sm">
            <search className="relative">
              <label htmlFor="graph-node-search" className="sr-only">
                {t.graph.searchSr}
              </label>
              <Search
                className="w-4 h-4 text-[#9b98a1] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="graph-node-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.graph.searchPlaceholder}
                className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-xs bg-[#09090d] border border-white/15 text-[#f2f0eb] placeholder:text-[#8e8b94] focus:border-[#dc2626]"
              />
            </search>
            {searchMatches.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-[#121218] border border-white/20 shadow-2xl divide-y divide-white/10 max-h-60 overflow-y-auto archival-scroll">
                {searchMatches.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => {
                      focusNode(node);
                      setSearch('');
                    }}
                    className="w-full min-h-[40px] px-3 py-2 text-left flex items-center justify-between gap-2 hover:bg-[#1a1a22] text-xs"
                  >
                    <span className="text-[#f2f0eb] truncate">{node.label}</span>
                    <span className="font-mono text-[0.6875rem] text-[#9b98a1] shrink-0">
                      {t.graph.nodeTypes[node.kind]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto max-w-full sm:flex-wrap pb-0.5 sm:pb-0"
            role="group"
            aria-label={t.graph.layersLabel}
          >
            {(
              [
                ['filament', t.graph.layerFilaments, NODE_COLORS.cluster.fill],
                ['plates', t.graph.layerArtworks, NODE_COLORS.plate.fill],
                ['collectives', t.graph.layerCollectives, NODE_COLORS.collective.fill],
                ['cities', t.graph.layerCities, NODE_COLORS.city.fill],
                ['dates', t.graph.layerDates, NODE_COLORS.date.fill],
              ] as const
            ).map(([key, label, dotColor]) => {
              const active = layers[key];
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                  className={`min-h-[40px] flex items-center gap-2 px-3 py-1.5 text-xs font-mono border transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#191922] border-white/30 text-[#f2f0eb]'
                      : 'bg-[#09090d] border-white/10 text-[#8e8b94] hover:text-[#d4d1c8]'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 shrink-0"
                    style={{
                      backgroundColor: active ? dotColor : 'transparent',
                      border: `1px solid ${dotColor}`,
                    }}
                    aria-hidden="true"
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Workspace: Interactive Graph Canvas + Contextual Inspector */}
        <div className="flex-1 min-h-0 grid grid-cols-1 grid-rows-[minmax(220px,54%)_minmax(0,46%)] lg:grid-rows-1 lg:grid-cols-12">
          {/* Interactive Graph Viewport */}
          <div className="lg:col-span-8 min-h-0 relative bg-[#070709] border-b lg:border-b-0 lg:border-r border-white/10 overflow-hidden select-none">
            <svg
              ref={svgRef}
              className="w-full h-full touch-none cursor-grab active:cursor-grabbing"
              viewBox="-480 -360 960 720"
              onPointerDown={handleSvgPointerDown}
              onPointerMove={handleSvgPointerMove}
              onPointerUp={handleSvgPointerUp}
              onPointerLeave={handleSvgPointerUp}
              onWheel={handleWheel}
            >
              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Edges Layer */}
                {baseGraph.edges.map((e) => {
                  const s = nodeById.get(e.source);
                  const tgt = nodeById.get(e.target);
                  if (!s || !tgt) return null;
                  const isHighlighted =
                    activeFocusId !== null &&
                    (e.source === activeFocusId || e.target === activeFocusId);
                  const dimmed = activeFocusId !== null && !isHighlighted;
                  return (
                    <line
                      key={e.id}
                      x1={s.x}
                      y1={s.y}
                      x2={tgt.x}
                      y2={tgt.y}
                      stroke={EDGE_COLORS[e.kind]}
                      strokeWidth={isHighlighted ? 2.2 : e.kind === 'filament' ? 1.4 : 0.9}
                      strokeOpacity={dimmed ? 0.08 : isHighlighted ? 0.95 : 0.34}
                      strokeDasharray={e.kind === 'filament' ? '5 4' : undefined}
                    />
                  );
                })}

                {/* Active Edge Relation Labels on Hover/Focus */}
                {activeFocusId &&
                  connectedEdges.length <= 24 &&
                  connectedEdges.map((e) => {
                    const s = nodeById.get(e.source);
                    const tgt = nodeById.get(e.target);
                    if (!s || !tgt) return null;
                    return (
                      <text
                        key={`lbl-${e.id}`}
                        x={(s.x + tgt.x) / 2}
                        y={(s.y + tgt.y) / 2 - 4}
                        textAnchor="middle"
                        fill={EDGE_COLORS[e.kind]}
                        fontFamily="'IBM Plex Mono', monospace"
                        fontSize="9"
                        opacity="0.92"
                        pointerEvents="none"
                      >
                        {t.graph.edgeLabels[e.kind]}
                      </text>
                    );
                  })}

                {/* Nodes Layer */}
                {nodesWithOverrides.map((n) => {
                  const palette = NODE_COLORS[n.kind];
                  const isSelected = n.id === selectedNodeId;
                  const isFocus = activeFocusId === null || neighborSet.has(n.id);
                  const showLabel =
                    n.kind === 'cluster' ||
                    n.kind === 'collective' ||
                    n.kind === 'city' ||
                    n.kind === 'date' ||
                    isSelected ||
                    hoveredNodeId === n.id ||
                    zoom >= 1.15 ||
                    (activeFocusId !== null && neighborSet.has(n.id));

                  return (
                    <g
                      key={n.id}
                      data-graph-node="true"
                      role="button"
                      tabIndex={0}
                      aria-label={`${t.graph.nodeTypes[n.kind]}: ${n.label}`}
                      transform={`translate(${n.x}, ${n.y})`}
                      opacity={isFocus ? 1 : 0.16}
                      className="cursor-pointer focus:outline-none"
                      onPointerEnter={(e) => {
                        if (e.pointerType !== 'touch') {
                          setHoveredNodeId(n.id);
                        }
                      }}
                      onPointerLeave={() =>
                        setHoveredNodeId((prev) => (prev === n.id ? null : prev))
                      }
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        nodeDragRef.current = {
                          nodeId: n.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: n.x,
                          origY: n.y,
                          moved: false,
                        };
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNodeId((prev) => (prev === n.id ? null : n.id));
                        }
                      }}
                      onDoubleClick={() => {
                        if (n.plate) {
                          onSelectPlate(n.plate);
                        }
                      }}
                    >
                      {isSelected && (
                        <circle
                          r={n.radius + 7}
                          fill="none"
                          stroke="#f2f0eb"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                      )}
                      <circle
                        r={n.radius}
                        fill={palette.fill}
                        stroke={palette.stroke}
                        strokeWidth={isSelected ? 2.4 : 1.4}
                      />
                      {showLabel && (
                        <text
                          y={n.radius + 13}
                          textAnchor="middle"
                          fill={palette.text}
                          fontFamily={
                            n.kind === 'cluster'
                              ? "'Barlow Condensed', sans-serif"
                              : "'IBM Plex Mono', monospace"
                          }
                          fontWeight={n.kind === 'cluster' ? '700' : '500'}
                          fontSize={n.kind === 'cluster' ? '13' : '10'}
                          letterSpacing={n.kind === 'cluster' ? '0.6' : '0'}
                          pointerEvents="none"
                        >
                          {n.label.length > 26 ? `${n.label.slice(0, 24)}…` : n.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            {/* Bottom-Right Viewport Zoom & Reset Controls */}
            <div className="absolute bottom-2 right-2 sm:bottom-3 sm:right-3 max-w-[calc(100%-1rem)] flex items-center gap-1 bg-[#0c0c11]/95 border border-white/15 p-1">
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.max(0.32, Number((z * 0.85).toFixed(2))))
                }
                aria-label={t.graph.zoomOutAria}
                className="w-10 h-10 flex items-center justify-center text-[#d4d1c8] hover:text-white hover:bg-[#191922] shrink-0"
              >
                <Minus className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setZoom((z) => Math.min(2.6, Number((z * 1.18).toFixed(2))))
                }
                aria-label={t.graph.zoomInAria}
                className="w-10 h-10 flex items-center justify-center text-[#d4d1c8] hover:text-white hover:bg-[#191922] shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={resetView}
                aria-label={t.graph.resetView}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3 text-xs font-mono text-[#d4d1c8] hover:text-white hover:bg-[#191922] shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.graph.resetView}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraggedPositions({});
                  setLayoutSeed((s) => s + 1);
                  resetView();
                }}
                aria-label={t.graph.relayout}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3 text-xs font-mono text-[#d4d1c8] hover:text-white hover:bg-[#191922] shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t.graph.relayout}</span>
              </button>
            </div>
          </div>

          {/* Right Contextual Node Inspector */}
          <aside className="lg:col-span-4 bg-[#0d0d13] flex flex-col min-h-0">
            {!selectedNode ? (
              <div className="p-4 sm:p-6 space-y-5 overflow-y-auto archival-scroll">
                <p className="text-sm leading-relaxed text-[#c4c1b8]">
                  {t.graph.inspectorHint}
                </p>

                {/* Legend */}
                <div className="pt-4 border-t border-white/10 space-y-2.5 text-xs font-mono">
                  {(
                    ['cluster', 'plate', 'collective', 'city', 'date'] as GraphNodeKind[]
                  ).map((kind) => (
                    <div key={kind} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 shrink-0"
                          style={{
                            backgroundColor: NODE_COLORS[kind].fill,
                            border: `1px solid ${NODE_COLORS[kind].stroke}`,
                          }}
                          aria-hidden="true"
                        />
                        <span className="text-[#e4e1d8]">{t.graph.nodeTypes[kind]}</span>
                      </div>
                      <span className="text-[#9b98a1] tabular-nums">
                        {nodesWithOverrides.filter((n) => n.kind === kind).length}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="p-4 sm:p-5 border-b border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[0.6875rem] uppercase tracking-wider text-[#f87171]">
                      {t.graph.nodeTypes[selectedNode.kind]}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedNodeId(null)}
                      className="min-h-[36px] px-2 text-xs font-mono text-[#9b98a1] hover:text-white"
                    >
                      {t.graph.clearFocus}
                    </button>
                  </div>

                  <div className="flex gap-3 items-start">
                    {selectedNode.plate && (
                      <button
                        type="button"
                        onClick={() => onSelectPlate(selectedNode.plate!)}
                        aria-label={t.graph.inspectArtwork}
                        className="w-16 aspect-[3/4] border border-white/15 hover:border-[#dc2626] bg-[#09090c] shrink-0 overflow-hidden cursor-pointer transition-colors"
                      >
                        <PlateVisual plate={selectedNode.plate} />
                      </button>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-display text-2xl font-bold text-[#f2f0eb] leading-tight">
                        {selectedNode.sublabel || selectedNode.label}
                      </h3>
                      {selectedNode.sublabel && (
                        <p className="mt-1 font-mono text-xs text-[#9b98a1] tabular-nums">
                          {selectedNode.label}
                        </p>
                      )}
                      <p className="mt-1.5 font-mono text-xs text-[#b5b2aa] tabular-nums">
                        {t.graph.connectionsCount(selectedConnections.length)}
                      </p>
                    </div>
                  </div>

                  {/* Direct Cross-Navigation Actions */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {selectedNode.plate && (
                      <button
                        type="button"
                        onClick={() => onSelectPlate(selectedNode.plate!)}
                        className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#dc2626] hover:bg-[#b91c1c] transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.graph.inspectArtwork}</span>
                      </button>
                    )}

                    {selectedNode.plate &&
                      (() => {
                        const safeOriginUrl = getSafeExternalUrl(selectedNode.plate.sourceUrl);
                        if (!safeOriginUrl) return null;
                        return (
                          <a
                            href={safeOriginUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#f2f0eb] bg-[#16161f] hover:bg-[#222230] border border-white/15 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5 text-[#f87171]" aria-hidden="true" />
                            <span>{t.graph.openOriginAsset}</span>
                          </a>
                        );
                      })()}

                    {selectedNode.cluster && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectCluster(selectedNode.cluster!.id);
                          onClose();
                        }}
                        className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#09090b] bg-[#f2f0eb] hover:bg-white transition-colors"
                      >
                        <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.graph.focusIn3d}</span>
                      </button>
                    )}

                    {selectedNode.dateFocus && onOpenCalendarDate && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCalendarDate(selectedNode.dateFocus!);
                        }}
                        className="min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#09090b] bg-[#f2f0eb] hover:bg-white transition-colors"
                      >
                        <CalendarIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.graph.viewInCalendar}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Connected Neighbors Traversal List */}
                <div className="flex-1 overflow-y-auto archival-scroll p-4 sm:p-5 space-y-2">
                  <h4 className="font-mono text-xs text-[#9b98a1] mb-2">
                    {t.graph.connectedNodesHeading} ({selectedConnections.length})
                  </h4>
                  <div className="divide-y divide-white/10 border-t border-white/10">
                    {selectedConnections.map(({ node, kind }) => (
                      <button
                        key={`${kind}-${node.id}`}
                        type="button"
                        onClick={() => focusNode(node)}
                        className="w-full min-h-[44px] py-2.5 flex items-center justify-between gap-3 text-left group hover:bg-white/[0.02] transition-colors"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span
                            className="w-2.5 h-2.5 shrink-0"
                            style={{ backgroundColor: NODE_COLORS[node.kind].fill }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#f2f0eb] group-hover:text-white truncate">
                              {node.sublabel || node.label}
                            </div>
                            <div className="font-mono text-[0.6875rem] text-[#9b98a1] truncate">
                              {t.graph.nodeTypes[node.kind]}
                            </div>
                          </div>
                        </div>
                        <span
                          className="font-mono text-[0.6875rem] shrink-0"
                          style={{ color: EDGE_COLORS[kind] }}
                        >
                          {t.graph.edgeLabels[kind]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </NativeDialog>
  );
};
