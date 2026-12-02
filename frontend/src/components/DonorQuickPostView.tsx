import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  PackagePlus,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  DietaryTag,
  FoodCategory,
  NetworkNode,
  RouteMatch,
  StorageTag,
} from '../types/network';
import { calculateUrgencyScore, getUrgencyTier } from '../algorithms/redistributionEngine';

export interface NewDonationInput {
  donorId: string;
  itemName: string;
  category: FoodCategory;
  storageTag: StorageTag;
  dietaryTag: DietaryTag;
  quantityKg: number;
  expiryMinutes: number;
}

interface DonorQuickPostViewProps {
  donors: NetworkNode[];
  onSubmitDonation: (input: NewDonationInput) => RouteMatch | null;
  onViewLiveMap: () => void;
}

const FOOD_CATEGORIES: Array<{ label: FoodCategory; defaultStorage: StorageTag; desc: string }> = [
  { label: 'Hot Meal', defaultStorage: 'Hot Meal', desc: 'Cooked trays, curries, catering' },
  { label: 'Refrigerated', defaultStorage: 'Refrigerated', desc: 'Dairy, salads, chilled bowls' },
  { label: 'Fresh Produce', defaultStorage: 'Refrigerated', desc: 'Fruits, leafy greens, veggies' },
  { label: 'Bakery', defaultStorage: 'Dry Goods', desc: 'Artisan bread, pastries, buns' },
  { label: 'Dry Goods', defaultStorage: 'Dry Goods', desc: 'Packaged grains, cereals, oats' },
];

export default function DonorQuickPostView({
  donors,
  onSubmitDonation,
  onViewLiveMap,
}: DonorQuickPostViewProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [category, setCategory] = useState<FoodCategory>('Hot Meal');
  const [storageTag, setStorageTag] = useState<StorageTag>('Hot Meal');
  const [dietaryTag, setDietaryTag] = useState<DietaryTag>('Vegetarian');
  const [itemName, setItemName] = useState('Hot Vegetable Biryani & Lentil Trays');
  const [quantityKg, setQuantityKg] = useState(32);
  const [expiryMinutes, setExpiryMinutes] = useState(95);
  const [donorId, setDonorId] = useState(donors[0]?.id ?? 'don_1');
  const [lastMatch, setLastMatch] = useState<RouteMatch | null>(null);

  const liveUrgency = useMemo(
    () => calculateUrgencyScore(expiryMinutes, Math.max(expiryMinutes * 2, 180), category, storageTag),
    [expiryMinutes, category, storageTag]
  );
  const tier = getUrgencyTier(expiryMinutes);

  const selectedDonor = donors.find((d) => d.id === donorId) ?? donors[0];

  const handleCategorySelect = (cat: FoodCategory, defStorage: StorageTag) => {
    setCategory(cat);
    setStorageTag(defStorage);
  };

  const handleConfirmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const match = onSubmitDonation({
      donorId,
      itemName: itemName.trim() || `${category} Surplus Batch`,
      category,
      storageTag,
      dietaryTag,
      quantityKg,
      expiryMinutes,
    });
    setLastMatch(match);
    setStep(1);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Stepper Header Card */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 mb-2">
              <PackagePlus className="w-3.5 h-3.5" />
              3-Step Instant Dispatch
            </div>
            <h2 className="text-xl font-extrabold tracking-tight">Donor Quick-Post Portal</h2>
            <p className="text-xs text-slate-500 dark:text-emerald-200/60 mt-0.5">
              Log surplus food and immediately compute the optimal NGO &amp; courier route.
            </p>
          </div>

          {/* Step Indicator Pills */}
          <div className="flex items-center gap-2 font-mono text-xs">
            {[1, 2, 3].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s as 1 | 2 | 3)}
                className={`px-3 py-1.5 rounded-xl border transition-all ${
                  step === s
                    ? 'bg-emerald-500 text-white border-emerald-400 shadow-md shadow-emerald-500/25 font-bold'
                    : step > s
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                    : 'bg-slate-100 dark:bg-[#090E0C] text-slate-400 border-emerald-950/10 dark:border-emerald-500/10'
                }`}
              >
                0{s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3-Step Form Card */}
      <form
        onSubmit={handleConfirmSubmit}
        className="p-6 rounded-2xl bg-white dark:bg-[#121B17] border border-emerald-950/10 dark:border-emerald-500/20 shadow-xl"
      >
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              className="space-y-5"
            >
              <div>
                <h3 className="text-sm font-bold flex items-center gap-2 mb-3">
                  <Utensils className="w-4 h-4 text-emerald-500" />
                  Step 1: Food Category &amp; Item Description
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {FOOD_CATEGORIES.map((c) => {
                    const active = category === c.label;
                    return (
                      <button
                        type="button"
                        key={c.label}
                        onClick={() => handleCategorySelect(c.label, c.defaultStorage)}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          active
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:text-white shadow-sm'
                            : 'bg-slate-50 dark:bg-[#090E0C]/70 border-emerald-950/10 dark:border-emerald-500/10 hover:border-emerald-500/30'
                        }`}
                      >
                        <div className="text-xs font-bold">{c.label}</div>
                        <div className="text-[11px] text-slate-500 dark:text-emerald-200/55 mt-0.5">
                          {c.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Surplus Item Title</label>
                  <input
                    type="text"
                    required
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g., Fresh Paneer Curry & Rice Trays"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-[#090E0C] border border-emerald-950/15 dark:border-emerald-500/20 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Dietary Classification</label>
                  <select
                    value={dietaryTag}
                    onChange={(e) => setDietaryTag(e.target.value as DietaryTag)}
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-[#090E0C] border border-emerald-950/15 dark:border-emerald-500/20 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="Vegetarian">Vegetarian</option>
                    <option value="Vegan">Vegan</option>
                    <option value="Halal / Mixed">Halal / Mixed</option>
                    <option value="Non-Veg">Non-Veg</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 transition-all"
                >
                  <span>Next: Quantity &amp; Expiry</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              className="space-y-5"
            >
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                Step 2: Quantity &amp; Safe Consumption Window
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090E0C]/70 border border-emerald-950/10 dark:border-emerald-500/15 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold">Surplus Quantity</span>
                    <span className="font-mono font-bold text-emerald-500 text-sm">
                      {quantityKg} kg ({Math.round(quantityKg * 2.5)} meals)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={120}
                    step={1}
                    value={quantityKg}
                    onChange={(e) => setQuantityKg(Number(e.target.value))}
                    className="w-full accent-emerald-500"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>5 kg</span>
                    <span>60 kg</span>
                    <span>120 kg</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090E0C]/70 border border-emerald-950/10 dark:border-emerald-500/15 space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold">Safe Expiry Window</span>
                    <span
                      className={`font-mono font-bold text-sm ${
                        tier === 'critical'
                          ? 'text-red-500'
                          : tier === 'urgent'
                          ? 'text-amber-500'
                          : 'text-emerald-500'
                      }`}
                    >
                      {expiryMinutes} mins ({(expiryMinutes / 60).toFixed(1)}h)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={25}
                    max={360}
                    step={5}
                    value={expiryMinutes}
                    onChange={(e) => setExpiryMinutes(Number(e.target.value))}
                    className="w-full accent-amber-500"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span className="text-red-500">25m (&lt;1h Critical)</span>
                    <span className="text-amber-500">180m</span>
                    <span>360m</span>
                  </div>
                </div>
              </div>

              {/* Live Urgency Telemetry Strip */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between ${
                  tier === 'critical'
                    ? 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400'
                    : tier === 'urgent'
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                    : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider">
                    Computed Spoilage Urgency Score
                  </div>
                  <div className="text-2xl font-mono font-extrabold mt-0.5">
                    {liveUrgency} <span className="text-xs font-normal">/ 100</span>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-mono font-bold uppercase border border-current">
                  {tier === 'critical' ? 'Critical < 1h' : tier === 'urgent' ? 'Urgent < 3h' : 'Stable'}
                </span>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-emerald-950/15 dark:border-emerald-500/20"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg shadow-emerald-500/25 transition-all"
                >
                  <span>Next: Pickup Location</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              className="space-y-5"
            >
              <h3 className="text-sm font-bold flex items-center gap-2">
                <MapPin className="w-4 h-4 text-cyan-500" />
                Step 3: Pickup Hub &amp; Instant Algorithmic Dispatch
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {donors.map((d) => {
                  const active = donorId === d.id;
                  return (
                    <button
                      type="button"
                      key={d.id}
                      onClick={() => setDonorId(d.id)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        active
                          ? 'bg-cyan-500/10 border-cyan-500 text-slate-900 dark:text-white'
                          : 'bg-slate-50 dark:bg-[#090E0C]/70 border-emerald-950/10 dark:border-emerald-500/15'
                      }`}
                    >
                      <div className="text-xs font-bold">{d.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-emerald-200/60 mt-0.5">
                        {d.address}
                      </div>
                      <div className="text-[10px] font-mono text-cyan-600 dark:text-cyan-400 mt-1">
                        {d.coords.lat.toFixed(4)}, {d.coords.lon.toFixed(4)}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Dispatch Summary Box */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090E0C]/80 border border-emerald-500/25 text-xs space-y-1.5">
                <div className="font-bold text-emerald-600 dark:text-emerald-400 uppercase font-mono text-[10px] tracking-wider">
                  Ready for Algorithmic Matching
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1">
                  <span>
                    Item: <strong>{itemName}</strong>
                  </span>
                  <span>
                    Weight: <strong className="font-mono">{quantityKg} kg</strong>
                  </span>
                  <span>
                    Window: <strong className="font-mono">{expiryMinutes} mins</strong>
                  </span>
                  <span>
                    Location: <strong>{selectedDonor?.name}</strong>
                  </span>
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-emerald-950/15 dark:border-emerald-500/20"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/25 hover:brightness-110 transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Post Surplus &amp; Compute Optimal Match</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </form>

      {/* Latest Best Match Confirmation Card */}
      {lastMatch && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 font-bold">
                Best Match Found &amp; Route Added to Live Map
              </div>
              <div className="text-sm font-bold mt-0.5">
                {lastMatch.itemName} ({lastMatch.quantityKg} kg) → {lastMatch.recipientName}
              </div>
              <div className="text-xs font-mono text-slate-600 dark:text-emerald-200/75 mt-1">
                Courier: {lastMatch.courierName} ({lastMatch.courierVehicle}) • ETA {lastMatch.etaMinutes} min •{' '}
                {lastMatch.distanceKm} km
              </div>
            </div>
          </div>

          <button
            onClick={onViewLiveMap}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-500 text-white hover:bg-emerald-600 shrink-0 transition-colors"
          >
            View on Live Map →
          </button>
        </motion.div>
      )}
    </div>
  );
}
