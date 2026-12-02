import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bike,
  Building2,
  Clock,
  Compass,
  Cpu,
  Flame,
  Gauge,
  MapPin,
  Navigation,
  Route,
  ShieldCheck,
  Sparkles,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import {
  AlgorithmId,
  AlgorithmMetrics,
  NetworkNode,
  RouteMatch,
  SurplusBatch,
} from '../types/network';
import { ROAD_LINKS, ROAD_WAYPOINTS } from '../data/seedNetwork';
import { getUrgencyTier } from '../algorithms/redistributionEngine';

interface LiveNetworkViewProps {
  nodes: NetworkNode[];
  batches: SurplusBatch[];
  matches: RouteMatch[];
  metrics: AlgorithmMetrics;
  activeAlgorithm: AlgorithmId;
  onSelectAlgorithm: (algo: AlgorithmId) => void;
  liveSecondsTick: number;
}

const ALGO_OPTIONS: Array<{
  id: AlgorithmId;
  title: string;
  shortDesc: string;
  complexity: string;
}> = [
  {
    id: 'greedy',
    title: 'Perishability-First Greedy',
    shortDesc: 'Prioritizes shortest expiry time first',
    complexity: 'O(N log N)',
  },
  {
    id: 'dijkstra',
    title: "Dijkstra's Shortest Path",
    shortDesc: 'Minimizes urban road graph distance',
    complexity: 'O((V+E) log V)',
  },
  {
    id: 'weighted',
    title: 'Weighted Multi-Objective',
    shortDesc: 'Balances urgency, distance & capacity',
    complexity: 'O(N³) Bipartite',
  },
];

function formatCountdown(minutes: number, secondsOffset: number): string {
  const totalSeconds = Math.max(0, Math.round(minutes * 60) - (secondsOffset % 60));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  }
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export default function LiveNetworkView({
  nodes,
  batches,
  matches,
  metrics,
  activeAlgorithm,
  onSelectAlgorithm,
  liveSecondsTick,
}: LiveNetworkViewProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [hoveredMatchId, setHoveredMatchId] = useState<string | null>(null);

  // Build quick lookup map for road topology background
  const pointLookup = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    nodes.forEach((n) => map.set(n.id, { x: n.coords.x, y: n.coords.y }));
    ROAD_WAYPOINTS.forEach((w) => map.set(w.id, { x: w.x, y: w.y }));
    return map;
  }, [nodes]);

  const batchesByDonor = useMemo(() => {
    const map = new Map<string, SurplusBatch[]>();
    for (const b of batches) {
      if (!map.has(b.donorId)) map.set(b.donorId, []);
      map.get(b.donorId)!.push(b);
    }
    return map;
  }, [batches]);

  const matchesByNode = useMemo(() => {
    const map = new Map<string, RouteMatch[]>();
    for (const m of matches) {
      for (const id of [m.donorId, m.recipientId, m.courierId]) {
        if (!map.has(id)) map.set(id, []);
        map.get(id)!.push(m);
      }
    }
    return map;
  }, [matches]);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const selectedNodeMatches = selectedNode ? matchesByNode.get(selectedNode.id) ?? [] : [];
  const selectedDonorBatches =
    selectedNode && selectedNode.kind === 'donor' ? batchesByDonor.get(selectedNode.id) ?? [] : [];

  return (
    <div className="space-y-4">
      {/* Live Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/15 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-emerald-200/60 font-semibold">
              Total Distance
            </div>
            <div className="text-xl font-mono font-bold text-cyan-600 dark:text-cyan-400 mt-0.5">
              {metrics.totalDistanceKm} km
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center">
            <Route className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/15 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-emerald-200/60 font-semibold">
              Spoilage Prevented
            </div>
            <div className="text-xl font-mono font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {metrics.spoilagePreventedPct}%
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/15 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-emerald-200/60 font-semibold">
              Avg. Delivery Time
            </div>
            <div className="text-xl font-mono font-bold text-amber-600 dark:text-amber-400 mt-0.5">
              {metrics.avgDeliveryTimeMins} min
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/15 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-emerald-200/60 font-semibold">
              Execution Time
            </div>
            <div className="text-xl font-mono font-bold text-slate-900 dark:text-white mt-0.5">
              {metrics.executionTimeMs.toFixed(2)} ms
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <Gauge className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Interactive City Network Map Container */}
      <div className="relative rounded-2xl overflow-hidden border border-emerald-950/15 dark:border-emerald-500/20 bg-[#EBF3EE] dark:bg-[#0B120F] shadow-xl min-h-[580px] h-[calc(100vh-230px)]">
        {/* Floating Algorithm Switcher Control Panel (Top-Center Compact Bar so all 15 nodes stay unobstructed) */}
        <div className="absolute top-3 left-3 right-3 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-10 rounded-2xl backdrop-blur-xl bg-white/88 dark:bg-[#121B17]/88 border border-emerald-950/10 dark:border-emerald-500/25 p-2 shadow-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 text-xs font-bold text-slate-800 dark:text-emerald-50 shrink-0">
            <Cpu className="w-3.5 h-3.5 text-cyan-500" />
            <span className="hidden md:inline">Engine:</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              {metrics.matchedCount} routes
            </span>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5">
            {ALGO_OPTIONS.map((algo) => {
              const selected = activeAlgorithm === algo.id;
              return (
                <button
                  key={algo.id}
                  onClick={() => onSelectAlgorithm(algo.id)}
                  title={`${algo.shortDesc} (${algo.complexity})`}
                  className={`px-2.5 py-1.5 rounded-xl border transition-all flex items-center gap-1.5 text-left ${
                    selected
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-900 dark:text-white shadow-sm'
                      : 'bg-white/60 dark:bg-[#090E0C]/60 border-transparent hover:border-emerald-500/25 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {selected && <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shrink-0" />}
                  <span className="text-[11px] font-bold whitespace-nowrap">{algo.title}</span>
                  <span className="hidden xl:inline text-[9px] font-mono px-1 py-0.5 rounded bg-slate-900/5 dark:bg-white/5 text-slate-500 dark:text-cyan-300">
                    {algo.complexity}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Floating Map Legend (Bottom-Left) */}
        <div className="hidden sm:flex absolute bottom-4 left-4 z-10 rounded-xl backdrop-blur-xl bg-white/85 dark:bg-[#121B17]/85 border border-emerald-950/10 dark:border-emerald-500/20 px-3.5 py-2.5 shadow-lg items-center gap-4 text-[11px]">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Donor (&ge;3h)
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            Urgent (&lt;3h)
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
            Critical (&lt;1h)
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
            NGO Shelter
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="w-4 h-0.5 bg-cyan-400 rounded" />
            Optimal Path
          </span>
        </div>

        {/* Interactive Node Hint (Bottom-Right) */}
        <div className="hidden md:flex absolute bottom-4 right-4 z-10 rounded-xl backdrop-blur-xl bg-white/80 dark:bg-[#121B17]/80 border border-emerald-950/10 dark:border-emerald-500/20 px-3 py-1.5 text-[11px] font-mono text-slate-600 dark:text-emerald-200/70 items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-emerald-500" />
          <span>Click any node to inspect shelf-life &amp; route telemetry</span>
        </div>

        {/* SVG City Network Canvas */}
        <svg
          viewBox="0 0 1000 600"
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full select-none"
        >
          <defs>
            {/* Subtle Eco Grid */}
            <pattern id="cityGrid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.6"
                className="text-emerald-900/10 dark:text-emerald-400/10"
              />
            </pattern>

            {/* Cyan Glow Filter for Active Routes */}
            <filter id="cyanGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Grid Background */}
          <rect width="1000" height="600" fill="url(#cityGrid)" />

          {/* Stylized Urban District Zones */}
          <g className="text-[11px] font-mono uppercase tracking-[0.22em] fill-emerald-950/25 dark:fill-emerald-300/20">
            <text x="115" y="65">North-West Sector</text>
            <text x="695" y="65">East Tech Corridor</text>
            <text x="415" y="300">Civic Downtown</text>
            <text x="120" y="555">West Market Hub</text>
            <text x="665" y="555">South Relief Zone</text>
          </g>

          {/* Underlying City Road Graph Edges */}
          <g>
            {ROAD_LINKS.map(([u, v], idx) => {
              const p1 = pointLookup.get(u);
              const p2 = pointLookup.get(v);
              if (!p1 || !p2) return null;
              return (
                <line
                  key={`road_${idx}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="currentColor"
                  strokeWidth={1.75}
                  className="text-slate-400/35 dark:text-emerald-500/15"
                />
              );
            })}
          </g>

          {/* Road Intersection Nodes */}
          <g>
            {ROAD_WAYPOINTS.map((wp) => (
              <circle
                key={wp.id}
                cx={wp.x}
                cy={wp.y}
                r={3}
                className="fill-slate-400/50 dark:fill-emerald-400/25"
              />
            ))}
          </g>

          {/* Active Algorithmic Routes (Animated Glowing SVG Paths) */}
          <g>
            {matches.map((match) => {
              if (match.deliveryPathPoints.length < 2) return null;
              const dStr = match.deliveryPathPoints
                .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
                .join(' ');
              const courierPickupStr = match.pathPoints
                .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
                .join(' ');

              const isHighlighted =
                hoveredMatchId === match.id ||
                selectedNodeId === match.donorId ||
                selectedNodeId === match.recipientId ||
                selectedNodeId === match.courierId;

              const tier = getUrgencyTier(match.expiryMinutes);
              const strokeColor =
                match.spoiledInTransit
                  ? '#EF4444'
                  : tier === 'critical'
                  ? '#06B6D4'
                  : '#06B6D4';

              return (
                <g
                  key={match.id}
                  onMouseEnter={() => setHoveredMatchId(match.id)}
                  onMouseLeave={() => setHoveredMatchId(null)}
                  className="cursor-pointer"
                >
                  {/* Soft courier approach line */}
                  <path
                    d={courierPickupStr}
                    fill="none"
                    stroke="#10B981"
                    strokeOpacity={isHighlighted ? 0.55 : 0.2}
                    strokeWidth={isHighlighted ? 2.5 : 1.5}
                    strokeDasharray="4 5"
                  />

                  {/* Glowing Cyan Algorithmic Route */}
                  <motion.path
                    key={`${activeAlgorithm}_${match.id}`}
                    initial={{ pathLength: 0, opacity: 0.3 }}
                    animate={{ pathLength: 1, opacity: isHighlighted ? 1 : 0.78 }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    d={dStr}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isHighlighted ? 4.2 : 2.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter="url(#cyanGlow)"
                  />

                  {/* Flowing Directional Dash Overlay */}
                  <path
                    d={dStr}
                    fill="none"
                    stroke="#ECFDF5"
                    strokeOpacity={isHighlighted ? 0.9 : 0.55}
                    strokeWidth={1.6}
                    strokeDasharray="6 12"
                    className="animate-route-flow"
                  />
                </g>
              );
            })}
          </g>

          {/* 15 Interactive Network Nodes */}
          <g>
            {nodes.map((node) => {
              const isSelected = selectedNodeId === node.id;
              const donorBatches = node.kind === 'donor' ? batchesByDonor.get(node.id) ?? [] : [];
              const activeDonorBatches = donorBatches.filter((b) => b.status !== 'expired');
              const minExpiry =
                activeDonorBatches.length > 0
                  ? Math.min(...activeDonorBatches.map((b) => b.expiryMinutes))
                  : 999;

              let fillHex = '#10B981'; // Emerald default for Donor
              let ringHex = '#34D399';
              let shouldPulse = false;

              if (node.kind === 'donor') {
                if (minExpiry < 60) {
                  fillHex = '#EF4444'; // Coral Red <1h
                  ringHex = '#F87171';
                  shouldPulse = true;
                } else if (minExpiry < 180) {
                  fillHex = '#F59E0B'; // Amber <3h
                  ringHex = '#FBBF24';
                  shouldPulse = true;
                }
              } else if (node.kind === 'recipient') {
                fillHex = '#8B5CF6'; // Violet NGO
                ringHex = '#A78BFA';
                shouldPulse = node.priorityLevel === 'high';
              } else {
                fillHex = '#06B6D4'; // Cyan Courier
                ringHex = '#22D3EE';
              }

              const radius = node.kind === 'courier' ? 12 : 16;

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.coords.x}, ${node.coords.y})`}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer group"
                >
                  {/* Pulsing Alert Halo */}
                  {(shouldPulse || isSelected) && (
                    <circle
                      r={radius + 6}
                      fill="none"
                      stroke={ringHex}
                      strokeWidth={2}
                      className="animate-node-pulse"
                    />
                  )}

                  {/* Selected Outer Ring */}
                  {isSelected && (
                    <circle
                      r={radius + 6}
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      strokeDasharray="3 3"
                    />
                  )}

                  {/* Node Core */}
                  <circle
                    r={radius}
                    fill={fillHex}
                    stroke="#090E0C"
                    strokeWidth={2.5}
                    className="transition-transform duration-200 group-hover:scale-110"
                  />

                  {/* Role Glyph */}
                  <text
                    y={4}
                    textAnchor="middle"
                    className="fill-white text-[11px] font-bold pointer-events-none"
                  >
                    {node.kind === 'donor' ? 'D' : node.kind === 'recipient' ? 'N' : 'C'}
                  </text>

                  {/* Node Label Pill */}
                  <g transform={`translate(0, ${radius + 15})`}>
                    <rect
                      x={-68}
                      y={-10}
                      width={136}
                      height={18}
                      rx={6}
                      className="fill-white/90 dark:fill-[#121B17]/90 stroke-emerald-950/15 dark:stroke-emerald-500/25"
                      strokeWidth={1}
                    />
                    <text
                      y={2}
                      textAnchor="middle"
                      className="fill-slate-800 dark:fill-emerald-50 text-[9.5px] font-semibold pointer-events-none"
                    >
                      {node.name.length > 21 ? `${node.name.slice(0, 19)}…` : node.name}
                    </text>
                  </g>

                  {/* Live Urgency Badge on Donor Nodes */}
                  {node.kind === 'donor' && activeDonorBatches.length > 0 && minExpiry < 180 && (
                    <g transform={`translate(${radius + 4}, ${-radius + 2})`}>
                      <rect
                        x={-16}
                        y={-9}
                        width={36}
                        height={15}
                        rx={7}
                        fill={minExpiry < 60 ? '#EF4444' : '#F59E0B'}
                      />
                      <text
                        x={2}
                        y={1.5}
                        textAnchor="middle"
                        className="fill-white font-mono text-[8.5px] font-bold pointer-events-none"
                      >
                        {minExpiry}m
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Glassmorphic Slide-Over Node Inspector Drawer */}
        <AnimatePresence>
          {selectedNode && (
            <motion.aside
              initial={{ x: '100%', opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              className="absolute top-3 right-3 bottom-3 w-[calc(100%-1.5rem)] sm:w-96 z-20 rounded-2xl backdrop-blur-2xl bg-white/92 dark:bg-[#121B17]/92 border border-emerald-950/15 dark:border-emerald-500/30 shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="p-4 border-b border-emerald-950/10 dark:border-emerald-500/15 flex items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-white ${
                      selectedNode.kind === 'donor'
                        ? 'bg-emerald-500'
                        : selectedNode.kind === 'recipient'
                        ? 'bg-violet-500'
                        : 'bg-cyan-500'
                    }`}
                  >
                    {selectedNode.kind === 'donor' ? (
                      <Utensils className="w-5 h-5" />
                    ) : selectedNode.kind === 'recipient' ? (
                      <Building2 className="w-5 h-5" />
                    ) : (
                      <Bike className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      {selectedNode.kind} • {selectedNode.subtitle}
                    </div>
                    <h3 className="text-sm font-extrabold leading-snug mt-0.5">{selectedNode.name}</h3>
                    <p className="text-[11px] text-slate-500 dark:text-emerald-200/60 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {selectedNode.address}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedNodeId(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors"
                  aria-label="Close drawer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Live GPS & Telemetry */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-slate-100/80 dark:bg-[#090E0C]/70 border border-emerald-950/10 dark:border-emerald-500/10">
                    <div className="text-[10px] text-slate-400">GPS Coordinates</div>
                    <div className="font-mono font-semibold mt-0.5">
                      {selectedNode.coords.lat.toFixed(4)}, {selectedNode.coords.lon.toFixed(4)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-100/80 dark:bg-[#090E0C]/70 border border-emerald-950/10 dark:border-emerald-500/10">
                    <div className="text-[10px] text-slate-400">
                      {selectedNode.kind === 'recipient'
                        ? 'Cold Chain'
                        : selectedNode.kind === 'courier'
                        ? 'Payload Max'
                        : 'Surplus Batches'}
                    </div>
                    <div className="font-mono font-semibold mt-0.5">
                      {selectedNode.kind === 'recipient'
                        ? selectedNode.hasColdStorage
                          ? 'Active 2°C'
                          : 'Ambient Only'
                        : selectedNode.kind === 'courier'
                        ? `${selectedNode.maxPayloadKg} kg`
                        : `${selectedDonorBatches.length} Active`}
                    </div>
                  </div>
                </div>

                {/* Recipient Capacity Bar */}
                {selectedNode.kind === 'recipient' && (
                  <div className="p-3 rounded-xl bg-slate-100/80 dark:bg-[#090E0C]/70 border border-emerald-950/10 dark:border-emerald-500/15 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500 dark:text-emerald-200/70">Shelter Capacity Usage</span>
                      <span className="font-mono font-bold text-violet-600 dark:text-violet-400">
                        {selectedNode.currentLoadKg} / {selectedNode.totalCapacityKg} kg
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              ((selectedNode.currentLoadKg ?? 0) /
                                (selectedNode.totalCapacityKg ?? 100)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-emerald-200/60 flex justify-between">
                      <span>Open Demand: {selectedNode.demandKg} kg</span>
                      <span>Diet: {selectedNode.dietaryPreference}</span>
                    </div>
                  </div>
                )}

                {/* Donor Surplus Items */}
                {selectedNode.kind === 'donor' && (
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-300/70">
                      Listed Surplus Batches
                    </div>
                    {selectedDonorBatches.map((batch) => {
                      const tier = getUrgencyTier(batch.expiryMinutes);
                      return (
                        <div
                          key={batch.id}
                          className="p-3 rounded-xl bg-slate-100/80 dark:bg-[#090E0C]/70 border border-emerald-950/10 dark:border-emerald-500/15 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-bold">{batch.itemName}</span>
                            <span
                              className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                tier === 'critical'
                                  ? 'bg-red-500/15 text-red-500 border border-red-500/30'
                                  : tier === 'urgent'
                                  ? 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                                  : 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                              }`}
                            >
                              {formatCountdown(batch.expiryMinutes, liveSecondsTick)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-emerald-200/65">
                            <span>{batch.quantityKg} kg • {batch.storageTag}</span>
                            <span>Urgency: {batch.urgencyScore}/100</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Active Algorithmic Matches */}
                <div className="space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-emerald-300/70 flex items-center justify-between">
                    <span>Computed Algorithmic Routes</span>
                    <span className="font-mono text-cyan-500">{selectedNodeMatches.length}</span>
                  </div>

                  {selectedNodeMatches.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-emerald-500/20 text-center text-xs text-slate-400">
                      No active routes assigned to this node.
                    </div>
                  ) : (
                    selectedNodeMatches.map((m) => (
                      <div
                        key={m.id}
                        className="p-3 rounded-xl bg-cyan-500/5 dark:bg-cyan-500/10 border border-cyan-500/25 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-cyan-700 dark:text-cyan-300 truncate">
                            {m.itemName}
                          </span>
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            Score {m.matchScore}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-emerald-100/80">
                          {m.donorName} → <strong>{m.recipientName}</strong>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-emerald-200/60 pt-1 border-t border-cyan-500/15">
                          <span>Courier: {m.courierName}</span>
                          <span>{m.distanceKm} km • ETA {m.etaMinutes}m</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
