import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Clock,
  Cpu,
  Leaf,
  PlusCircle,
  Scale,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import {
  AlgorithmId,
  AlgorithmMetrics,
  NetworkNode,
  RouteMatch,
  SurplusBatch,
  ViewTab,
} from '../types/network';
import {
  computeUnoptimizedBaseline,
  getUrgencyTier,
} from '../algorithms/redistributionEngine';

interface QuickDashboardViewProps {
  nodes: NetworkNode[];
  batches: SurplusBatch[];
  matches: RouteMatch[];
  metrics: AlgorithmMetrics;
  activeAlgorithm: AlgorithmId;
  onSelectAlgorithm: (algo: AlgorithmId) => void;
  onNavigate: (tab: ViewTab) => void;
  onConfirmReceipt: (batchId: string) => void;
}

const ALGO_PILLS: Array<{ id: AlgorithmId; label: string }> = [
  { id: 'weighted', label: 'Multi-Objective' },
  { id: 'dijkstra', label: "Dijkstra's Path" },
  { id: 'greedy', label: 'Greedy Expiry' },
];

export default function QuickDashboardView({
  nodes,
  batches,
  matches,
  metrics,
  activeAlgorithm,
  onSelectAlgorithm,
  onNavigate,
  onConfirmReceipt,
}: QuickDashboardViewProps) {
  const recipients = useMemo(() => nodes.filter((n) => n.kind === 'recipient'), [nodes]);
  const baseline = useMemo(() => computeUnoptimizedBaseline(batches), [batches]);

  const sortedMatches = useMemo(
    () => [...matches].sort((a, b) => a.expiryMinutes - b.expiryMinutes),
    [matches]
  );

  const miniChartData = useMemo(
    () => [
      {
        name: 'Rescued (kg)',
        Baseline: baseline.rescuedKg,
        Optimized: metrics.totalFoodRescuedKg,
      },
      {
        name: 'Saved (%)',
        Baseline: baseline.spoilagePreventedPct,
        Optimized: metrics.spoilagePreventedPct,
      },
      {
        name: 'ETA (min)',
        Baseline: baseline.avgDeliveryTimeMins,
        Optimized: metrics.avgDeliveryTimeMins,
      },
    ],
    [baseline, metrics]
  );

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Clean Top Summary Strip */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Quick Command Overview</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-1">
            Smart Food Redistribution Status
          </h2>
          <p className="text-xs text-slate-500 dark:text-emerald-200/60 mt-0.5">
            Real-time surplus matching across {nodes.length} urban nodes •{' '}
            <span className="font-mono text-cyan-600 dark:text-cyan-400">
              {metrics.executionTimeMs.toFixed(2)} ms
            </span>{' '}
            compute latency
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Algorithm Pills */}
          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#090E0C] border border-emerald-950/10 dark:border-emerald-500/15">
            {ALGO_PILLS.map((pill) => {
              const active = activeAlgorithm === pill.id;
              return (
                <button
                  key={pill.id}
                  onClick={() => onSelectAlgorithm(pill.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    active
                      ? 'bg-emerald-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-emerald-500'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => onNavigate('network')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25 hover:bg-cyan-500/20 transition-colors"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Live Map</span>
          </button>

          <button
            onClick={() => onNavigate('donor')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-white hover:bg-emerald-600 shadow-md shadow-emerald-500/20 transition-all"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Post Surplus</span>
          </button>
        </div>
      </div>

      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-emerald-200/60 font-semibold">
            <span>Food Rescued</span>
            <Scale className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
            {metrics.totalFoodRescuedKg} <span className="text-xs font-normal text-slate-400">kg</span>
          </div>
          <div className="mt-1 text-[11px] font-mono text-slate-400">
            {metrics.co2PreventedKg} kg CO₂ avoided
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 }}
          className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-emerald-200/60 font-semibold">
            <span>Meals Provided</span>
            <Utensils className="w-4 h-4 text-cyan-500" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-mono font-extrabold">
            {metrics.mealsProvided}
          </div>
          <div className="mt-1 text-[11px] font-mono text-slate-400">
            Across {metrics.matchedCount} active routes
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-emerald-200/60 font-semibold">
            <span>Spoilage Prevented</span>
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-mono font-extrabold text-cyan-600 dark:text-cyan-400">
            {metrics.spoilagePreventedPct}%
          </div>
          <div className="mt-1 text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
            +{Math.max(0, Math.round((metrics.spoilagePreventedPct - baseline.spoilagePreventedPct) * 10) / 10)}% vs baseline
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-emerald-200/60 font-semibold">
            <span>Avg Delivery ETA</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-mono font-extrabold text-amber-600 dark:text-amber-400">
            {metrics.avgDeliveryTimeMins} <span className="text-xs font-normal text-slate-400">min</span>
          </div>
          <div className="mt-1 text-[11px] font-mono text-slate-400">
            {metrics.totalDistanceKm} km total fleet route
          </div>
        </motion.div>
      </div>

      {/* Main 2-Column Clean Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Priority Dispatch Queue (7 cols) */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Leaf className="w-4 h-4 text-emerald-500" />
                Active Priority Dispatches
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-emerald-200/60">
                Sorted by spoilage urgency for immediate oversight
              </p>
            </div>
            <button
              onClick={() => onNavigate('ngo')}
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              <span>Full Feed</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[360px] pr-1">
            {sortedMatches.map((m) => {
              const tier = getUrgencyTier(m.expiryMinutes);
              const isConfirmed = m.status === 'confirmed';
              return (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090E0C]/75 border border-emerald-950/10 dark:border-emerald-500/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isConfirmed
                            ? 'bg-emerald-500'
                            : tier === 'critical'
                            ? 'bg-red-500 animate-pulse'
                            : tier === 'urgent'
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                      />
                      <span className="text-xs font-bold truncate">{m.itemName}</span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                        {m.quantityKg} kg
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-emerald-200/60 truncate">
                      {m.donorName} → <strong className="text-slate-700 dark:text-emerald-100">{m.recipientName}</strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right font-mono">
                      <div
                        className={`text-[11px] font-bold ${
                          isConfirmed
                            ? 'text-emerald-500'
                            : tier === 'critical'
                            ? 'text-red-500'
                            : tier === 'urgent'
                            ? 'text-amber-500'
                            : 'text-emerald-500'
                        }`}
                      >
                        {isConfirmed ? 'CONFIRMED' : `${m.expiryMinutes}m left`}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {m.courierName} • {m.etaMinutes}m ETA
                      </div>
                    </div>

                    <button
                      onClick={() => onConfirmReceipt(m.batchId)}
                      disabled={isConfirmed}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-all ${
                        isConfirmed
                          ? 'bg-emerald-500/15 text-emerald-500 cursor-default'
                          : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isConfirmed ? 'Done' : 'Confirm'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Baseline Gain + Shelter Capacities (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Compact Optimization Gain Chart */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-500" />
                Baseline vs. Optimized Gain
              </h3>
              <button
                onClick={() => onNavigate('analytics')}
                className="text-xs font-semibold text-cyan-600 dark:text-cyan-400 hover:underline flex items-center gap-1"
              >
                <span>Analytics</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="h-40 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={miniChartData} margin={{ top: 5, right: 5, left: -22, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#94A3B8' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121B17',
                      borderColor: 'rgba(16,185,129,0.35)',
                      borderRadius: '10px',
                      color: '#ECFDF5',
                      fontSize: '11px',
                    }}
                  />
                  <Bar dataKey="Baseline" fill="#64748B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Optimized" fill="#10B981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Shelter Capacity Overview */}
          <div className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Building2 className="w-4 h-4 text-violet-500" />
              NGO Shelter Capacity
            </h3>
            <div className="space-y-2.5">
              {recipients.map((r) => {
                const cap = r.totalCapacityKg ?? 100;
                const load = r.currentLoadKg ?? 40;
                const pct = Math.min(100, Math.round((load / cap) * 100));
                return (
                  <div key={r.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium truncate max-w-[200px]">{r.name}</span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-emerald-200/70">
                        {load}/{cap} kg
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
