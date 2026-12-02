import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { motion } from 'framer-motion';
import {
  Award,
  BarChart3,
  Cpu,
  Leaf,
  Scale,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import {
  AlgorithmId,
  AlgorithmMetrics,
  HourlyFlowPoint,
  NetworkNode,
  SurplusBatch,
} from '../types/network';
import {
  computeUnoptimizedBaseline,
  runRedistributionAlgorithm,
} from '../algorithms/redistributionEngine';

interface AnalyticsDashboardViewProps {
  nodes: NetworkNode[];
  batches: SurplusBatch[];
  activeAlgorithm: AlgorithmId;
  activeMetrics: AlgorithmMetrics;
  confirmedCount: number;
  hourlySeries: HourlyFlowPoint[];
  onSelectAlgorithm: (algo: AlgorithmId) => void;
}

function AnimatedNumber({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    const start = display;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      setDisplay(value);
      return;
    }
    const duration = 450;
    const startTime = performance.now();
    let frame = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(start + diff * eased);
      if (progress < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{display.toFixed(decimals)}</>;
}

export default function AnalyticsDashboardView({
  nodes,
  batches,
  activeAlgorithm,
  activeMetrics,
  confirmedCount,
  hourlySeries,
  onSelectAlgorithm,
}: AnalyticsDashboardViewProps) {
  // Run all 3 algorithms + unoptimized baseline live on current network state
  const comparisonData = useMemo(() => {
    const greedy = runRedistributionAlgorithm('greedy', nodes, batches).metrics;
    const dijkstra = runRedistributionAlgorithm('dijkstra', nodes, batches).metrics;
    const weighted = runRedistributionAlgorithm('weighted', nodes, batches).metrics;
    const baseline = computeUnoptimizedBaseline(batches);

    return {
      rows: [greedy, dijkstra, weighted],
      baseline,
    };
  }, [nodes, batches]);

  const barChartData = useMemo(() => {
    const { baseline } = comparisonData;
    return [
      {
        metric: 'Food Rescued (kg)',
        'Unoptimized Baseline': baseline.rescuedKg,
        'Algorithm-Optimized': activeMetrics.totalFoodRescuedKg,
      },
      {
        metric: 'Spoiled Waste (kg)',
        'Unoptimized Baseline': baseline.spoiledKg,
        'Algorithm-Optimized': activeMetrics.spoiledKg,
      },
      {
        metric: 'Waste Prevented (%)',
        'Unoptimized Baseline': baseline.spoilagePreventedPct,
        'Algorithm-Optimized': activeMetrics.spoilagePreventedPct,
      },
      {
        metric: 'Avg Delivery (min)',
        'Unoptimized Baseline': baseline.avgDeliveryTimeMins,
        'Algorithm-Optimized': activeMetrics.avgDeliveryTimeMins,
      },
    ];
  }, [comparisonData, activeMetrics]);

  return (
    <div className="space-y-6">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-emerald-200/60 uppercase tracking-wider">
              Total Food Rescued
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
            <AnimatedNumber value={activeMetrics.totalFoodRescuedKg} decimals={1} />{' '}
            <span className="text-sm font-normal text-slate-400">kg</span>
          </div>
          <div className="mt-2 text-[11px] font-mono text-slate-500 dark:text-emerald-200/60">
            +{Math.max(0, Math.round(activeMetrics.totalFoodRescuedKg - comparisonData.baseline.rescuedKg))} kg vs naive baseline
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-emerald-200/60 uppercase tracking-wider">
              Meals Provided
            </span>
            <div className="w-8 h-8 rounded-xl bg-cyan-500/15 text-cyan-500 flex items-center justify-center">
              <Utensils className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-mono font-extrabold text-slate-900 dark:text-white">
            <AnimatedNumber value={activeMetrics.mealsProvided} />
          </div>
          <div className="mt-2 text-[11px] font-mono text-slate-500 dark:text-emerald-200/60">
            {confirmedCount} confirmed NGO handoffs
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-emerald-200/60 uppercase tracking-wider">
              CO₂ Emissions Prevented
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Leaf className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
            <AnimatedNumber value={activeMetrics.co2PreventedKg} decimals={1} />{' '}
            <span className="text-sm font-normal text-slate-400">kg</span>
          </div>
          <div className="mt-2 text-[11px] font-mono text-slate-500 dark:text-emerald-200/60">
            2.54 kg CO₂e diverted / kg food
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-emerald-200/60 uppercase tracking-wider">
              Redistribution Efficiency
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 text-3xl font-mono font-extrabold text-cyan-600 dark:text-cyan-400">
            <AnimatedNumber value={activeMetrics.efficiencyPct} decimals={1} />%
          </div>
          <div className="mt-2 text-[11px] font-mono text-slate-500 dark:text-emerald-200/60">
            Mode: {activeMetrics.algorithmName}
          </div>
        </motion.div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Unoptimized Baseline vs Algorithm-Optimized */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-500" />
                Unoptimized Baseline vs. Algorithm-Optimized
              </h2>
              <p className="text-xs text-slate-500 dark:text-emerald-200/60 mt-0.5">
                Live waste reduction &amp; transit latency comparison
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.12)" />
                <XAxis dataKey="metric" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121B17',
                    borderColor: 'rgba(16,185,129,0.35)',
                    borderRadius: '12px',
                    color: '#ECFDF5',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="Unoptimized Baseline" fill="#64748B" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Algorithm-Optimized" fill="#10B981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Hourly Surplus Supply vs NGO Demand Matching */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-cyan-500" />
                Hourly Surplus Supply vs. NGO Demand Matching
              </h2>
              <p className="text-xs text-slate-500 dark:text-emerald-200/60 mt-0.5">
                Real-time city supply curve &amp; matched fulfillment throughput
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlySeries} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
                <defs>
                  <linearGradient id="gradDemand" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradMatched" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradSurplus" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(16,185,129,0.12)" />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121B17',
                    borderColor: 'rgba(6,182,212,0.35)',
                    borderRadius: '12px',
                    color: '#ECFDF5',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="demandKg"
                  name="NGO Demand (kg)"
                  stroke="#F59E0B"
                  fill="url(#gradDemand)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="surplusKg"
                  name="Surplus Supply (kg)"
                  stroke="#10B981"
                  fill="url(#gradSurplus)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="matchedKg"
                  name="Matched Flow (kg)"
                  stroke="#06B6D4"
                  fill="url(#gradMatched)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Algorithm Performance Comparison Table */}
      <div className="p-5 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
              <Cpu className="w-4 h-4 text-cyan-500" />
              Algorithm Performance Benchmark Table
            </h2>
            <p className="text-xs text-slate-500 dark:text-emerald-200/60">
              Click any row to switch the active engine across the Live Network Map
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 self-start">
            Evaluated on {batches.length} live batches
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-emerald-950/10 dark:border-emerald-500/15 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-emerald-200/55">
                <th className="py-3 px-3">Algorithm Strategy</th>
                <th className="py-3 px-3">Time Complexity</th>
                <th className="py-3 px-3 text-right">Avg Match Latency</th>
                <th className="py-3 px-3 text-right">Total Distance</th>
                <th className="py-3 px-3 text-right">Avg Delivery</th>
                <th className="py-3 px-3 text-right">Spoilage Rate</th>
                <th className="py-3 px-3 text-right">Rescued</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-950/5 dark:divide-emerald-500/10">
              {comparisonData.rows.map((row) => {
                const isSelected = row.algorithmId === activeAlgorithm;
                const spoilageRate = Math.round((100 - row.spoilagePreventedPct) * 10) / 10;
                return (
                  <tr
                    key={row.algorithmId}
                    onClick={() => onSelectAlgorithm(row.algorithmId)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-emerald-500/10 dark:bg-emerald-500/15'
                        : 'hover:bg-slate-100/70 dark:hover:bg-white/5'
                    }`}
                  >
                    <td className="py-3.5 px-3 font-bold flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isSelected ? 'bg-cyan-400 animate-pulse' : 'bg-slate-400/50'
                        }`}
                      />
                      <span>{row.algorithmName}</span>
                      {isSelected && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-600 dark:text-cyan-300">
                          ACTIVE
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-cyan-600 dark:text-cyan-400">
                      {row.timeComplexity}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-right">{row.executionTimeMs.toFixed(2)} ms</td>
                    <td className="py-3.5 px-3 font-mono text-right">{row.totalDistanceKm} km</td>
                    <td className="py-3.5 px-3 font-mono text-right">{row.avgDeliveryTimeMins} min</td>
                    <td className="py-3.5 px-3 font-mono text-right">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          spoilageRate === 0
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : spoilageRate < 15
                            ? 'bg-amber-500/15 text-amber-500'
                            : 'bg-red-500/15 text-red-500'
                        }`}
                      >
                        {spoilageRate}%
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-right font-bold text-emerald-600 dark:text-emerald-400">
                      {row.totalFoodRescuedKg} kg
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
