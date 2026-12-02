import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Building2,
  CheckCircle2,
  Clock,
  Filter,
  Flame,
  PackageCheck,
  Snowflake,
  Truck,
} from 'lucide-react';
import { NetworkNode, RouteMatch, StorageTag } from '../types/network';
import { getUrgencyTier } from '../algorithms/redistributionEngine';

interface NgoRecipientFeedViewProps {
  recipients: NetworkNode[];
  matches: RouteMatch[];
  onConfirmReceipt: (batchId: string) => void;
  liveSecondsTick: number;
}

function formatTimer(minutes: number, secondsOffset: number): string {
  const totalSeconds = Math.max(0, Math.round(minutes * 60) - (secondsOffset % 60));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function NgoRecipientFeedView({
  recipients,
  matches,
  onConfirmReceipt,
  liveSecondsTick,
}: NgoRecipientFeedViewProps) {
  const [storageFilter, setStorageFilter] = useState<'ALL' | StorageTag>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'in_transit' | 'confirmed'>('ALL');
  const [selectedNgoId, setSelectedNgoId] = useState<string>('ALL');

  const recipientMap = useMemo(
    () => new Map(recipients.map((r) => [r.id, r])),
    [recipients]
  );

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (storageFilter !== 'ALL' && m.storageTag !== storageFilter) return false;
      if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
      if (selectedNgoId !== 'ALL' && m.recipientId !== selectedNgoId) return false;
      return true;
    });
  }, [matches, storageFilter, statusFilter, selectedNgoId]);

  return (
    <div className="space-y-6">
      {/* Filter Command Strip */}
      <div className="p-4 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-emerald-200/60 flex items-center gap-1.5 mr-1">
            <Filter className="w-3.5 h-3.5 text-emerald-500" />
            Storage:
          </span>
          {(['ALL', 'Refrigerated', 'Hot Meal', 'Dry Goods'] as const).map((tag) => (
            <button
              key={tag}
              onClick={() => setStorageFilter(tag)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                storageFilter === tag
                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-sm'
                  : 'bg-slate-50 dark:bg-[#090E0C] border-emerald-950/10 dark:border-emerald-500/15 text-slate-600 dark:text-slate-300 hover:border-emerald-500/35'
              }`}
            >
              {tag === 'ALL' ? 'All Tags' : tag}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedNgoId}
            onChange={(e) => setSelectedNgoId(e.target.value)}
            className="px-3 py-1.5 rounded-xl text-xs bg-slate-50 dark:bg-[#090E0C] border border-emerald-950/15 dark:border-emerald-500/20 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="ALL">All NGOs &amp; Shelters ({recipients.length})</option>
            {recipients.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>

          <div className="flex rounded-xl overflow-hidden border border-emerald-950/15 dark:border-emerald-500/20 text-xs">
            {(['ALL', 'in_transit', 'confirmed'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 font-semibold transition-colors ${
                  statusFilter === st
                    ? 'bg-cyan-500 text-white'
                    : 'bg-slate-50 dark:bg-[#090E0C] text-slate-500 dark:text-slate-300'
                }`}
              >
                {st === 'ALL' ? 'All' : st === 'in_transit' ? 'In Transit' : 'Confirmed'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Incoming Deliveries Card Grid */}
      {filteredMatches.length === 0 ? (
        <div className="p-12 rounded-2xl border border-dashed border-emerald-500/25 text-center space-y-2">
          <PackageCheck className="w-8 h-8 text-emerald-500 mx-auto opacity-75" />
          <div className="text-sm font-bold">No matching deliveries for the selected filters</div>
          <p className="text-xs text-slate-500 dark:text-emerald-200/60">
            Clear filters or click "Simulate Surplus Rush" in the top bar to inject new dispatches.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredMatches.map((match) => {
            const ngo = recipientMap.get(match.recipientId);
            const tier = getUrgencyTier(match.expiryMinutes);
            const isConfirmed = match.status === 'confirmed';

            const ngoTotalCap = ngo?.totalCapacityKg ?? 120;
            const ngoCurrentLoad = (ngo?.currentLoadKg ?? 40) + (isConfirmed ? match.quantityKg : 0);
            const capacityPct = Math.min(100, Math.round((ngoCurrentLoad / ngoTotalCap) * 100));

            return (
              <motion.div
                layout
                key={match.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-5 rounded-2xl border transition-all flex flex-col justify-between gap-4 ${
                  isConfirmed
                    ? 'bg-white/60 dark:bg-[#121B17]/60 border-emerald-500/30 opacity-85'
                    : 'bg-white dark:bg-[#121B17] border-emerald-950/10 dark:border-emerald-500/20 shadow-sm hover:border-emerald-500/40'
                }`}
              >
                <div className="space-y-3">
                  {/* Top Badges */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                          match.storageTag === 'Refrigerated'
                            ? 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-300 border-cyan-500/25'
                            : match.storageTag === 'Hot Meal'
                            ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/25'
                            : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 border-emerald-500/25'
                        }`}
                      >
                        {match.storageTag === 'Refrigerated' ? (
                          <Snowflake className="w-3 h-3" />
                        ) : match.storageTag === 'Hot Meal' ? (
                          <Flame className="w-3 h-3" />
                        ) : null}
                        {match.storageTag}
                      </span>

                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-[#090E0C] text-slate-600 dark:text-slate-300 border border-emerald-950/10 dark:border-emerald-500/15">
                        {match.dietaryTag}
                      </span>
                    </div>

                    {/* Live Expiry Countdown */}
                    <span
                      className={`font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 shrink-0 ${
                        isConfirmed
                          ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                          : tier === 'critical'
                          ? 'bg-red-500/15 text-red-500 border-red-500/30 animate-pulse'
                          : tier === 'urgent'
                          ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                          : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                      }`}
                    >
                      <Clock className="w-3 h-3" />
                      {isConfirmed ? 'DELIVERED' : formatTimer(match.expiryMinutes, liveSecondsTick)}
                    </span>
                  </div>

                  {/* Food Item & Donor */}
                  <div>
                    <h3 className="text-sm font-extrabold leading-snug">{match.itemName}</h3>
                    <p className="text-xs text-slate-500 dark:text-emerald-200/60 mt-0.5">
                      From <strong>{match.donorName}</strong>
                    </p>
                  </div>

                  {/* Destination NGO + Courier */}
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090E0C]/80 border border-emerald-950/10 dark:border-emerald-500/15 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-emerald-200/60 flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-violet-500" />
                        Destination
                      </span>
                      <span className="font-bold text-violet-600 dark:text-violet-300 truncate max-w-[180px]">
                        {match.recipientName}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-emerald-200/60 flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-cyan-500" />
                        Courier
                      </span>
                      <span className="font-mono text-[11px]">
                        {match.courierName} • ETA {match.etaMinutes}m
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-emerald-950/5 dark:border-emerald-500/10 font-mono text-[11px]">
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                        {match.quantityKg} kg ({match.mealsCount} meals)
                      </span>
                      <span className="text-cyan-600 dark:text-cyan-400">
                        {match.distanceKm} km • Score {match.matchScore}
                      </span>
                    </div>
                  </div>

                  {/* NGO Capacity Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-500 dark:text-emerald-200/60">
                        Shelter Intake Capacity
                      </span>
                      <span className="font-mono font-semibold">
                        {ngoCurrentLoad} / {ngoTotalCap} kg ({capacityPct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all duration-500"
                        style={{ width: `${capacityPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* One-Click Confirm Receipt Action */}
                <button
                  onClick={() => onConfirmReceipt(match.batchId)}
                  disabled={isConfirmed}
                  className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                    isConfirmed
                      ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 cursor-default'
                      : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-md shadow-emerald-500/20 active:scale-[0.98]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isConfirmed ? 'Receipt Confirmed • Impact Logged' : 'Confirm Receipt'}</span>
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
