import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Sparkles, X, Zap } from 'lucide-react';
import CommandShell from './components/CommandShell';
import QuickDashboardView from './components/QuickDashboardView';
import LiveNetworkView from './components/LiveNetworkView';
import AnalyticsDashboardView from './components/AnalyticsDashboardView';
import DonorQuickPostView, { NewDonationInput } from './components/DonorQuickPostView';
import NgoRecipientFeedView from './components/NgoRecipientFeedView';
import {
  AlgorithmId,
  BackendSummary,
  HourlyFlowPoint,
  NetworkNode,
  RouteMatch,
  SurplusBatch,
  ThemeMode,
  ViewTab,
} from './types/network';
import {
  HOURLY_FLOW_SERIES,
  INITIAL_BATCHES,
  INITIAL_NODES,
} from './data/seedNetwork';
import {
  calculateUrgencyScore,
  runRedistributionAlgorithm,
} from './algorithms/redistributionEngine';

interface ToastBanner {
  id: number;
  title: string;
  subtitle: string;
  tone: 'emerald' | 'amber' | 'cyan';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [activeTab, setActiveTab] = useState<ViewTab>('dashboard');
  const [activeAlgorithm, setActiveAlgorithm] = useState<AlgorithmId>('weighted');
  const [nodes, setNodes] = useState<NetworkNode[]>(INITIAL_NODES);
  const [batches, setBatches] = useState<SurplusBatch[]>(INITIAL_BATCHES);
  const [confirmedBatchIds, setConfirmedBatchIds] = useState<Set<string>>(() => new Set());
  const [hourlySeries, setHourlySeries] = useState<HourlyFlowPoint[]>(HOURLY_FLOW_SERIES);
  const [rushCount, setRushCount] = useState(0);
  const [liveSecondsTick, setLiveSecondsTick] = useState(0);
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const [backendBusy, setBackendBusy] = useState(false);
  const [backendSummary, setBackendSummary] = useState<BackendSummary>({
    status: 'checking',
    donorsCount: 0,
    recipientsCount: 0,
    volunteersCount: 0,
    activeBatchesCount: 0,
    totalSurplusKg: 0,
    deliveriesCount: 0,
  });

  const refreshBackendState = async () => {
    try {
      const [healthRes, networkRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/network'),
      ]);
      if (!healthRes.ok || !networkRes.ok) {
        throw new Error('Backend unavailable');
      }
      const networkData = await networkRes.json();
      const s = networkData.summary ?? {};
      setBackendSummary({
        status: 'online',
        donorsCount: s.donors_count ?? 0,
        recipientsCount: s.recipients_count ?? 0,
        volunteersCount: s.volunteers_count ?? 0,
        activeBatchesCount: s.active_batches_count ?? 0,
        totalSurplusKg: s.total_surplus_kg ?? 0,
        deliveriesCount: s.deliveries_count ?? 0,
        lastCheckedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      });
    } catch {
      setBackendSummary((prev) => ({ ...prev, status: 'offline' }));
    }
  };

  useEffect(() => {
    refreshBackendState();
  }, []);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // 1-second live countdown ticker
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveSecondsTick((t) => {
        const next = t + 1;
        // Decrement batch expiryMinutes every 60 ticks (1 minute)
        if (next % 60 === 0) {
          setBatches((prev) =>
            prev.map((b) => ({
              ...b,
              expiryMinutes: Math.max(0, b.expiryMinutes - 1),
            }))
          );
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const showToast = (title: string, subtitle: string, tone: ToastBanner['tone'] = 'emerald') => {
    const id = Date.now();
    setToast({ id, title, subtitle, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 5500);
  };

  // Reactive algorithmic matching computation
  const { matches, metrics } = useMemo(
    () => runRedistributionAlgorithm(activeAlgorithm, nodes, batches, confirmedBatchIds),
    [activeAlgorithm, nodes, batches, confirmedBatchIds]
  );

  const donors = useMemo(() => nodes.filter((n) => n.kind === 'donor'), [nodes]);
  const recipients = useMemo(() => nodes.filter((n) => n.kind === 'recipient'), [nodes]);

  const criticalCount = useMemo(
    () => batches.filter((b) => b.expiryMinutes > 0 && b.expiryMinutes < 60).length,
    [batches]
  );
  const urgentCount = useMemo(
    () => batches.filter((b) => b.expiryMinutes >= 60 && b.expiryMinutes < 180).length,
    [batches]
  );

  const handleSelectAlgorithm = (algo: AlgorithmId) => {
    setActiveAlgorithm(algo);
    const label =
      algo === 'weighted'
        ? 'Weighted Multi-Objective'
        : algo === 'dijkstra'
        ? "Dijkstra's Shortest Path"
        : 'Perishability-First Greedy';
    showToast(`Switched to ${label}`, 'Routes dynamically recalculated across city road graph.', 'cyan');
  };

  const handleSimulateRush = () => {
    const rushIndex = rushCount + 1;
    const rushTemplates: Array<Omit<SurplusBatch, 'id' | 'createdAt' | 'urgencyScore' | 'status'>> = [
      {
        donorId: 'don_1',
        donorName: 'Grand Orchid Banquet Hall',
        itemName: `Gala Banquet Rush #${rushIndex}: Gourmet Biryani`,
        category: 'Hot Meal',
        storageTag: 'Hot Meal',
        dietaryTag: 'Halal / Mixed',
        quantityKg: 38,
        expiryMinutes: 42, // Critical <1h
        initialShelfLifeMinutes: 150,
      },
      {
        donorId: 'don_6',
        donorName: 'GreenLeaf Bistro & Deli',
        itemName: `Evening Rush #${rushIndex}: Chilled Wrap Platters`,
        category: 'Refrigerated',
        storageTag: 'Refrigerated',
        dietaryTag: 'Vegan',
        quantityKg: 24,
        expiryMinutes: 98, // Urgent <3h
        initialShelfLifeMinutes: 240,
      },
    ];

    const newBatches: SurplusBatch[] = rushTemplates.map((tpl, idx) => ({
      ...tpl,
      id: `rush_${Date.now()}_${idx}`,
      createdAt: Date.now(),
      status: 'available',
      urgencyScore: calculateUrgencyScore(
        tpl.expiryMinutes,
        tpl.initialShelfLifeMinutes,
        tpl.category,
        tpl.storageTag
      ),
    }));

    setBatches((prev) => [...newBatches, ...prev]);
    setRushCount((c) => c + 1);
    setHourlySeries((prev) =>
      prev.map((pt, i) =>
        i === prev.length - 1
          ? {
              ...pt,
              surplusKg: pt.surplusKg + 62,
              matchedKg: pt.matchedKg + 60,
              demandKg: pt.demandKg + 45,
            }
          : pt
      )
    );

    showToast(
      'Surplus Rush Simulated (+62 kg)',
      'Injected 2 high-urgency batches & re-optimized active fleet corridors.',
      'amber'
    );

    fetch('/api/simulate/spike', { method: 'POST' })
      .then(() => refreshBackendState())
      .catch(() => {});
  };

  const handleResetSimulation = () => {
    setNodes(INITIAL_NODES);
    setBatches(INITIAL_BATCHES);
    setConfirmedBatchIds(new Set());
    setHourlySeries(HOURLY_FLOW_SERIES);
    setRushCount(0);
    showToast('Network Reset', 'Restored 15 nodes and baseline surplus inventory.', 'emerald');

    fetch('/api/reset', { method: 'POST' })
      .then(() => refreshBackendState())
      .catch(() => {});
  };

  const handleRunBackendMatch = async () => {
    setBackendBusy(true);
    try {
      const res = await fetch('/api/match/smart', { method: 'POST' });
      if (!res.ok) throw new Error('Smart match API error');
      const data = await res.json();
      await refreshBackendState();
      showToast(
        `FastAPI Smart Match (${data.matches_count ?? 0} batches)`,
        data.message ?? 'Backend bipartite optimization & 2-opt routing completed.',
        'cyan'
      );
    } catch {
      showToast('Backend Sync Failed', 'Could not reach FastAPI /api/match/smart.', 'amber');
    } finally {
      setBackendBusy(false);
    }
  };

  const handleSubmitDonation = (input: NewDonationInput): RouteMatch | null => {
    const donorNode = nodes.find((n) => n.id === input.donorId) ?? donors[0];
    const newBatch: SurplusBatch = {
      id: `donated_${Date.now()}`,
      donorId: donorNode.id,
      donorName: donorNode.name,
      itemName: input.itemName,
      category: input.category,
      storageTag: input.storageTag,
      dietaryTag: input.dietaryTag,
      quantityKg: input.quantityKg,
      expiryMinutes: input.expiryMinutes,
      initialShelfLifeMinutes: Math.max(input.expiryMinutes * 2, 180),
      urgencyScore: calculateUrgencyScore(
        input.expiryMinutes,
        Math.max(input.expiryMinutes * 2, 180),
        input.category,
        input.storageTag
      ),
      status: 'available',
      createdAt: Date.now(),
    };

    const nextBatches = [newBatch, ...batches];
    setBatches(nextBatches);

    // Immediately execute active algorithm to get Best Match details for toast
    const result = runRedistributionAlgorithm(
      activeAlgorithm,
      nodes,
      nextBatches,
      confirmedBatchIds
    );
    const assignedMatch = result.matches.find((m) => m.batchId === newBatch.id) ?? null;

    setHourlySeries((prev) =>
      prev.map((pt, i) =>
        i === prev.length - 1
          ? {
              ...pt,
              surplusKg: pt.surplusKg + input.quantityKg,
              matchedKg: pt.matchedKg + (assignedMatch ? assignedMatch.quantityKg : 0),
            }
          : pt
      )
    );

    if (assignedMatch) {
      showToast(
        `Best Match Found: ${assignedMatch.recipientName}`,
        `Courier ${assignedMatch.courierName} dispatched • ETA ${assignedMatch.etaMinutes}m (${assignedMatch.distanceKm} km)`,
        'emerald'
      );
    } else {
      showToast('Surplus Registered', `${newBatch.itemName} queued for next courier window.`, 'amber');
    }

    const categoryMap: Record<string, string> = {
      'Hot Meal': 'cooked_meal',
      Refrigerated: 'dairy',
      'Dry Goods': 'packaged',
      Bakery: 'bakery',
      'Fresh Produce': 'produce',
    };
    const storageMap: Record<string, string> = {
      'Hot Meal': 'hot',
      Refrigerated: 'chilled',
      'Dry Goods': 'ambient',
    };
    const dietaryMap: Record<string, string> = {
      Vegetarian: 'veg',
      Vegan: 'vegan',
      'Non-Veg': 'non_veg',
      'Halal / Mixed': 'non_veg',
    };

    fetch('/api/donations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        donor_id: donorNode.id,
        food_name: input.itemName,
        food_category: categoryMap[input.category] ?? 'cooked_meal',
        quantity_kg: input.quantityKg,
        dietary_tag: dietaryMap[input.dietaryTag] ?? 'veg',
        storage_requirement: storageMap[input.storageTag] ?? 'ambient',
        hours_remaining: Math.max(0.25, Number((input.expiryMinutes / 60).toFixed(2))),
      }),
    })
      .then(() => refreshBackendState())
      .catch(() => {});

    return assignedMatch;
  };

  const handleConfirmReceipt = (batchId: string) => {
    const matched = matches.find((m) => m.batchId === batchId);
    setConfirmedBatchIds((prev) => {
      const next = new Set(prev);
      next.add(batchId);
      return next;
    });

    if (matched) {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === matched.recipientId
            ? {
                ...n,
                currentLoadKg: Math.min(
                  n.totalCapacityKg ?? 200,
                  (n.currentLoadKg ?? 0) + matched.quantityKg
                ),
                demandKg: Math.max(0, (n.demandKg ?? 0) - matched.quantityKg),
              }
            : n
        )
      );
      showToast(
        `Receipt Confirmed by ${matched.recipientName}`,
        `+${matched.quantityKg} kg (${matched.mealsCount} meals) logged to verified impact stats.`,
        'emerald'
      );
    }
  };

  return (
    <CommandShell
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      theme={theme}
      toggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      activeAlgorithm={activeAlgorithm}
      onSimulateRush={handleSimulateRush}
      onResetSimulation={handleResetSimulation}
      rushCount={rushCount}
      criticalCount={criticalCount}
      urgentCount={urgentCount}
      activeMatchesCount={matches.length}
      totalRescuedKg={metrics.totalFoodRescuedKg}
      backendSummary={backendSummary}
      backendBusy={backendBusy}
      onRunBackendMatch={handleRunBackendMatch}
    >
      {/* Animated Glassmorphic Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            className={`fixed bottom-5 right-5 z-50 max-w-sm p-4 rounded-2xl backdrop-blur-xl shadow-2xl border flex items-start gap-3 ${
              toast.tone === 'amber'
                ? 'bg-amber-950/90 border-amber-500/40 text-amber-50'
                : toast.tone === 'cyan'
                ? 'bg-slate-900/95 border-cyan-500/40 text-cyan-50'
                : 'bg-[#121B17]/95 border-emerald-500/45 text-emerald-50'
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {toast.tone === 'amber' ? (
                <Zap className="w-5 h-5 text-amber-400" />
              ) : toast.tone === 'cyan' ? (
                <Sparkles className="w-5 h-5 text-cyan-400" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold">{toast.title}</div>
              <div className="text-[11px] opacity-80 mt-0.5 leading-snug">{toast.subtitle}</div>
            </div>
            <button
              onClick={() => setToast(null)}
              className="p-1 rounded-lg hover:bg-white/10 transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Smooth Page Transitions across the Views */}
      <AnimatePresence mode="wait">
        {activeTab === 'dashboard' && (
          <motion.div
            key="view-dashboard"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <QuickDashboardView
              nodes={nodes}
              batches={batches}
              matches={matches}
              metrics={metrics}
              activeAlgorithm={activeAlgorithm}
              onSelectAlgorithm={handleSelectAlgorithm}
              onNavigate={setActiveTab}
              onConfirmReceipt={handleConfirmReceipt}
            />
          </motion.div>
        )}

        {activeTab === 'network' && (
          <motion.div
            key="view-network"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <LiveNetworkView
              nodes={nodes}
              batches={batches}
              matches={matches}
              metrics={metrics}
              activeAlgorithm={activeAlgorithm}
              onSelectAlgorithm={handleSelectAlgorithm}
              liveSecondsTick={liveSecondsTick}
            />
          </motion.div>
        )}

        {activeTab === 'analytics' && (
          <motion.div
            key="view-analytics"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <AnalyticsDashboardView
              nodes={nodes}
              batches={batches}
              activeAlgorithm={activeAlgorithm}
              activeMetrics={metrics}
              confirmedCount={confirmedBatchIds.size}
              hourlySeries={hourlySeries}
              onSelectAlgorithm={handleSelectAlgorithm}
            />
          </motion.div>
        )}

        {activeTab === 'donor' && (
          <motion.div
            key="view-donor"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <DonorQuickPostView
              donors={donors}
              onSubmitDonation={handleSubmitDonation}
              onViewLiveMap={() => setActiveTab('network')}
            />
          </motion.div>
        )}

        {activeTab === 'ngo' && (
          <motion.div
            key="view-ngo"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
          >
            <NgoRecipientFeedView
              recipients={recipients}
              matches={matches}
              onConfirmReceipt={handleConfirmReceipt}
              liveSecondsTick={liveSecondsTick}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </CommandShell>
  );
}
