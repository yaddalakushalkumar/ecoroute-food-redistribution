import React from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  LayoutDashboard,
  Leaf,
  Moon,
  PlusCircle,
  RotateCcw,
  Sun,
  Zap,
  Cpu,
  Clock,
  ShieldCheck,
  Server,
  ExternalLink,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { AlgorithmId, BackendSummary, ThemeMode, ViewTab } from '../types/network';

interface CommandShellProps {
  activeTab: ViewTab;
  setActiveTab: (tab: ViewTab) => void;
  theme: ThemeMode;
  toggleTheme: () => void;
  activeAlgorithm: AlgorithmId;
  onSimulateRush: () => void;
  onResetSimulation: () => void;
  rushCount: number;
  criticalCount: number;
  urgentCount: number;
  activeMatchesCount: number;
  totalRescuedKg: number;
  backendSummary: BackendSummary;
  backendBusy: boolean;
  onRunBackendMatch: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: ViewTab;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'dashboard',
    label: 'Quick Dashboard',
    shortDesc: 'Clean Overview & KPIs',
    icon: LayoutDashboard,
  },
  {
    id: 'network',
    label: 'Live Network',
    shortDesc: 'City SVG Map & Routing',
    icon: Activity,
  },
  {
    id: 'analytics',
    label: 'Impact & Analytics',
    shortDesc: 'KPIs & Algo Benchmarks',
    icon: BarChart3,
  },
  {
    id: 'donor',
    label: 'Donor Quick-Post',
    shortDesc: '3-Step Surplus Logger',
    icon: PlusCircle,
  },
  {
    id: 'ngo',
    label: 'NGO & Recipient Feed',
    shortDesc: 'Incoming Deliveries',
    icon: Building2,
  },
];

const ALGO_BADGE_LABELS: Record<AlgorithmId, string> = {
  greedy: 'Perishability-First Greedy',
  dijkstra: "Dijkstra's Shortest Path",
  weighted: 'Weighted Multi-Objective',
};

export default function CommandShell({
  activeTab,
  setActiveTab,
  theme,
  toggleTheme,
  activeAlgorithm,
  onSimulateRush,
  onResetSimulation,
  rushCount,
  criticalCount,
  urgentCount,
  activeMatchesCount,
  totalRescuedKg,
  backendSummary,
  backendBusy,
  onRunBackendMatch,
  children,
}: CommandShellProps) {
  const currentNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F7F5] dark:bg-[#090E0C] text-slate-900 dark:text-emerald-50 transition-colors duration-300">
      {/* Left Eco-Tech Sidebar */}
      <aside className="lg:w-72 shrink-0 border-b lg:border-b-0 lg:border-r border-emerald-950/10 dark:border-emerald-500/15 bg-white/90 dark:bg-[#121B17]/95 backdrop-blur-xl flex flex-col justify-between z-30">
        <div>
          {/* Brand Logo */}
          <div className="h-16 px-5 flex items-center justify-between border-b border-emerald-950/10 dark:border-emerald-500/15">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/25">
                <Leaf className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-extrabold text-sm tracking-tight flex items-center gap-1.5">
                  <span>EcoRoute</span>
                  <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                    v2.4
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-emerald-200/60 leading-none mt-0.5">
                  Food Rescue Command
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Menu */}
          <nav className="p-3 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible">
            <div className="hidden lg:block px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest text-slate-400 dark:text-emerald-300/50">
              Command Views
            </div>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all shrink-0 lg:w-full group ${
                    isActive
                      ? 'text-emerald-700 dark:text-emerald-300 font-semibold'
                      : 'text-slate-600 dark:text-slate-300/80 hover:text-slate-900 dark:hover:text-white hover:bg-emerald-500/5'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeSidebarPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-emerald-500/12 dark:bg-emerald-500/15 border border-emerald-500/30"
                    />
                  )}
                  <Icon
                    className={`w-4 h-4 relative z-10 shrink-0 ${
                      isActive ? 'text-emerald-600 dark:text-emerald-400' : 'opacity-75 group-hover:opacity-100'
                    }`}
                  />
                  <div className="relative z-10">
                    <div className="text-xs sm:text-sm leading-tight">{item.label}</div>
                    <div className="hidden lg:block text-[10px] text-slate-400 dark:text-emerald-200/50 mt-0.5">
                      {item.shortDesc}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Telemetry Panel (Desktop) */}
        <div className="hidden lg:block p-4 m-3 rounded-2xl bg-slate-50 dark:bg-[#090E0C]/80 border border-emerald-950/10 dark:border-emerald-500/15 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-emerald-300/60">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Network Pulse
            </span>
            <span>LIVE</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/10">
              <div className="text-[10px] text-slate-400 dark:text-emerald-200/50">Critical &lt;1h</div>
              <div className="text-base font-mono font-bold text-red-500 flex items-center gap-1 mt-0.5">
                <Clock className="w-3.5 h-3.5" />
                {criticalCount}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/10">
              <div className="text-[10px] text-slate-400 dark:text-emerald-200/50">Urgent &lt;3h</div>
              <div className="text-base font-mono font-bold text-amber-500 flex items-center gap-1 mt-0.5">
                <Zap className="w-3.5 h-3.5" />
                {urgentCount}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-emerald-950/10 dark:border-emerald-500/10 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-emerald-200/60">Active Routes</span>
            <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
              {activeMatchesCount} paths
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-emerald-200/60">Food Rescued</span>
            <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
              {totalRescuedKg} kg
            </span>
          </div>

          {/* Unified FastAPI Backend Telemetry */}
          <div className="pt-2.5 border-t border-emerald-950/10 dark:border-emerald-500/15 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-emerald-200/80">
                <Server className="w-3 h-3 text-cyan-500" />
                FastAPI SQLite
              </span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  backendSummary.status === 'online'
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : backendSummary.status === 'checking'
                    ? 'bg-amber-500/15 text-amber-500'
                    : 'bg-rose-500/15 text-rose-500'
                }`}
              >
                {backendSummary.status.toUpperCase()}
              </span>
            </div>

            {backendSummary.status === 'online' && (
              <div className="grid grid-cols-3 gap-1.5 text-[10px] font-mono text-center">
                <div className="py-1 px-1 rounded-lg bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/10">
                  <div className="text-slate-400">Batches</div>
                  <div className="font-bold text-slate-800 dark:text-emerald-200">
                    {backendSummary.activeBatchesCount}
                  </div>
                </div>
                <div className="py-1 px-1 rounded-lg bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/10">
                  <div className="text-slate-400">Surplus</div>
                  <div className="font-bold text-slate-800 dark:text-emerald-200">
                    {backendSummary.totalSurplusKg}kg
                  </div>
                </div>
                <div className="py-1 px-1 rounded-lg bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/10">
                  <div className="text-slate-400">Matched</div>
                  <div className="font-bold text-cyan-600 dark:text-cyan-400">
                    {backendSummary.deliveriesCount}
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center gap-1.5 pt-0.5">
              <button
                onClick={onRunBackendMatch}
                disabled={backendBusy || backendSummary.status !== 'online'}
                className="flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25 hover:bg-cyan-500/25 disabled:opacity-50 transition-colors"
              >
                {backendBusy ? 'Running...' : 'Run API Match'}
              </button>
              <a
                href="/docs"
                target="_blank"
                rel="noreferrer"
                className="p-1.5 rounded-lg border border-emerald-950/15 dark:border-emerald-500/20 bg-white dark:bg-[#121B17] text-slate-600 dark:text-emerald-300 hover:border-cyan-500/40 transition-colors"
                title="Open FastAPI Swagger Docs (/docs)"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 border-b border-emerald-950/10 dark:border-emerald-500/15 bg-white/80 dark:bg-[#090E0C]/85 backdrop-blur-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight truncate">
              {currentNav.label}
            </h1>
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25">
              <Cpu className="w-3 h-3" />
              {ALGO_BADGE_LABELS[activeAlgorithm]}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden xl:flex items-center gap-1.5 text-[11px] font-mono text-emerald-700 dark:text-emerald-400/90 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Zero-Waste SLA Active</span>
            </div>

            {/* Persistent Simulate Surplus Rush Button */}
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={onSimulateRush}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white shadow-lg shadow-amber-500/25 hover:brightness-110 transition-all"
              title="Inject high-urgency surplus rush batches and re-optimize live routes"
            >
              <Zap className="w-3.5 h-3.5 fill-current" />
              <span>Simulate Surplus Rush</span>
              {rushCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-black/25 font-mono text-[10px]">
                  +{rushCount}
                </span>
              )}
            </motion.button>

            <button
              onClick={onResetSimulation}
              className="p-2 rounded-xl border border-emerald-950/15 dark:border-emerald-500/20 bg-white dark:bg-[#121B17] text-slate-600 dark:text-emerald-200/70 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors"
              title="Reset Network Demo"
              aria-label="Reset Network Demo"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Light / Dark Mode Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-emerald-950/15 dark:border-emerald-500/20 bg-white dark:bg-[#121B17] text-slate-700 dark:text-amber-300 hover:border-emerald-500/40 transition-colors"
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label="Toggle color theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Active View Stage */}
        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
