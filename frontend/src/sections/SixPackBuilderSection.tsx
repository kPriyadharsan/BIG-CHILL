import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Minus, PackagePlus, Plus, RotateCcw, Shuffle, X } from 'lucide-react';
import type { BeverageProduct, FlavorId, SixPackBundlePolicy } from '../types/beverage';
import { formatMoney } from '../services/api';
import { CanThumbnail } from '../components/CanThumbnail';
import { FlavorBadge } from '../components/FlavorBadge';

interface SixPackBuilderSectionProps {
  products: BeverageProduct[];
  activeFlavor: BeverageProduct;
  sixPackPolicy: SixPackBundlePolicy;
  onAddSixPack: (slots: FlavorId[]) => void;
  onSlotSound: (pitch?: number) => void;
}

export function SixPackBuilderSection({
  products,
  activeFlavor,
  sixPackPolicy,
  onAddSixPack,
  onSlotSound,
}: SixPackBuilderSectionProps) {
  const [slots, setSlots] = useState<FlavorId[]>(['yuzu-coast', 'blood-orange']);
  const [justAdded, setJustAdded] = useState(false);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const countByFlavor = useMemo(() => {
    const map: Record<string, number> = {};
    slots.forEach((id) => {
      map[id] = (map[id] ?? 0) + 1;
    });
    return map;
  }, [slots]);

  const rawValueCents = useMemo(
    () => slots.reduce((sum, id) => sum + (productMap.get(id)?.priceCents ?? 400), 0),
    [slots, productMap]
  );

  const isComplete = slots.length === sixPackPolicy.size;
  const savingsCents = isComplete ? Math.max(0, rawValueCents - sixPackPolicy.bundlePriceCents) : 0;

  const handleAddFlavor = (id: FlavorId) => {
    if (slots.length >= sixPackPolicy.size) return;
    setSlots((prev) => [...prev, id]);
    onSlotSound(0.88 + slots.length * 0.08);
  };

  const handleRemoveOneFlavor = (id: FlavorId) => {
    setSlots((prev) => {
      const idx = prev.lastIndexOf(id);
      if (idx === -1) return prev;
      const copy = [...prev];
      copy.splice(idx, 1);
      return copy;
    });
  };

  const handleRemoveAtSlot = (slotIdx: number) => {
    setSlots((prev) => prev.filter((_, idx) => idx !== slotIdx));
  };

  const handlePresetAllIn = () => {
    setSlots([
      'yuzu-coast',
      'blood-orange',
      'glacier-mint',
      'midnight-fig',
      'yuzu-coast',
      'blood-orange',
    ]);
    onSlotSound(1.15);
  };

  const handlePresetNight = () => {
    setSlots([
      'midnight-fig',
      'midnight-fig',
      'blood-orange',
      'blood-orange',
      'glacier-mint',
      'glacier-mint',
    ]);
    onSlotSound(1.05);
  };

  const handleCommitPack = () => {
    if (!isComplete) return;
    onAddSixPack(slots);
    setJustAdded(true);
    window.setTimeout(() => {
      setJustAdded(false);
    }, 1800);
  };

  const { palette } = activeFlavor;

  return (
    <section
      id="six-pack"
      className="relative py-24 sm:py-32 px-5 sm:px-8 lg:px-10 transition-colors duration-700"
      style={{
        backgroundColor: `${palette.wordmark}12`,
      }}
      aria-labelledby="sixpack-heading"
    >
      <div className="max-w-[1440px] mx-auto">
        <div data-bc-reveal className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] opacity-60 mb-3">
              Custom Bundle · {sixPackPolicy.size}-Can Carrier
            </p>
            <h2
              id="sixpack-heading"
              className="font-display font-extrabold text-4xl sm:text-6xl tracking-[-0.04em] leading-[0.95]"
            >
              Build your
              <br />
              six-pack.
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handlePresetAllIn}
              className="h-9 px-3.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 hover:bg-white/60 transition-colors cursor-pointer"
              style={{ borderColor: `${palette.ink}25` }}
            >
              <Shuffle className="w-3.5 h-3.5" />
              All-In Mix
            </button>
            <button
              type="button"
              onClick={handlePresetNight}
              className="h-9 px-3.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 hover:bg-white/60 transition-colors cursor-pointer"
              style={{ borderColor: `${palette.ink}25` }}
            >
              Evening Set
            </button>
            <button
              type="button"
              disabled={slots.length === 0}
              onClick={() => setSlots([])}
              className="h-9 px-3.5 rounded-full text-xs font-bold border inline-flex items-center gap-1.5 hover:bg-white/60 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              style={{ borderColor: `${palette.ink}25` }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Sculpted 6-slot visual carrier tray */}
          <div
            data-bc-reveal
            className="lg:col-span-7 rounded-[36px] p-6 sm:p-10 bg-white border shadow-[0_24px_60px_-28px_rgba(0,0,0,0.12)]"
            style={{ borderColor: `${palette.ink}12` }}
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="font-display font-extrabold text-xl sm:text-2xl tracking-[-0.02em]">
                  Your chilled crate
                </p>
                <p className="text-xs opacity-60 mt-0.5">
                  Tap any filled slot to pop a can back out.
                </p>
              </div>
              <span
                className="font-mono-tech text-sm font-bold px-3.5 py-1.5 rounded-full tabular-nums"
                style={{
                  backgroundColor: isComplete ? '#065F46' : `${palette.ink}0F`,
                  color: isComplete ? '#ECFDF5' : palette.ink,
                }}
              >
                {slots.length} / {sixPackPolicy.size}
              </span>
            </div>

            {/* 2x3 Physical carrier slots */}
            <div
              className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5 p-4 sm:p-6 rounded-[28px]"
              style={{ backgroundColor: `${palette.backdrop}` }}
            >
              {Array.from({ length: sixPackPolicy.size }, (_, slotIdx) => {
                const flavorId = slots[slotIdx];
                const product = flavorId ? productMap.get(flavorId) : null;
                return (
                  <div
                    key={slotIdx}
                    className="relative aspect-[4/5] rounded-2xl flex flex-col items-center justify-center p-3 transition-all"
                    style={{
                      backgroundColor: product ? `${product.palette.liquidTop}24` : 'transparent',
                      border: product
                        ? `1.5px solid ${product.palette.wordmark}88`
                        : `1.5px dashed ${palette.ink}28`,
                    }}
                  >
                    <span className="absolute top-2.5 left-3 font-mono-tech text-[10px] opacity-40">
                      0{slotIdx + 1}
                    </span>

                    <AnimatePresence mode="wait">
                      {product ? (
                        <motion.button
                          key={`${slotIdx}-${product.id}`}
                          type="button"
                          onClick={() => handleRemoveAtSlot(slotIdx)}
                          aria-label={`Remove ${product.name} from slot ${slotIdx + 1}`}
                          initial={{ y: -26, opacity: 0, scale: 0.85 }}
                          animate={{ y: 0, opacity: 1, scale: 1 }}
                          exit={{ y: -20, opacity: 0, scale: 0.78 }}
                          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                          className="group relative flex flex-col items-center justify-center w-full h-full cursor-pointer"
                        >
                          <CanThumbnail
                            flavor={product}
                            className="w-16 sm:w-20 h-auto drop-shadow-lg transition-transform group-hover:-translate-y-1.5"
                          />
                          <span className="mt-2 font-bold text-[11px] sm:text-xs tracking-tight text-center leading-tight">
                            {product.name}
                          </span>
                          <span className="absolute top-0 right-0 w-6 h-6 rounded-full bg-white/90 text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm">
                            <X className="w-3.5 h-3.5" />
                          </span>
                        </motion.button>
                      ) : (
                        <motion.div
                          key={`empty-${slotIdx}`}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="text-center opacity-35"
                        >
                          <Plus className="w-5 h-5 mx-auto mb-1" />
                          <span className="font-mono-tech text-[10px] uppercase tracking-wider">
                            Empty slot
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

            {/* Progress bar */}
            <div className="mt-5 h-2 rounded-full bg-black/8 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                animate={{ width: `${(slots.length / sixPackPolicy.size) * 100}%` }}
                transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                style={{ backgroundColor: isComplete ? '#059669' : palette.wordmark }}
              />
            </div>
          </div>

          {/* Right: Flavor selector steppers + live checkout summary */}
          <div data-bc-reveal className="lg:col-span-5 space-y-4">
            <div className="space-y-2.5">
              {products.map((product) => {
                const qty = countByFlavor[product.id] ?? 0;
                return (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-white border transition-all"
                    style={{
                      borderColor: qty > 0 ? product.palette.wordmark : `${palette.ink}12`,
                    }}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                        style={{ backgroundColor: product.palette.backdrop }}
                      >
                        <FlavorBadge flavorId={product.id} color={product.palette.wordmark} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display font-bold text-lg leading-tight truncate">
                          {product.name}
                        </p>
                        <p className="text-xs opacity-60">
                          {formatMoney(product.priceCents)} single · {product.nutrition.calories} cal
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        aria-label={`Remove one ${product.name} from six-pack`}
                        disabled={qty === 0}
                        onClick={() => handleRemoveOneFlavor(product.id)}
                        className="w-9 h-9 rounded-full border border-black/15 flex items-center justify-center hover:bg-black/5 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-6 text-center font-bold text-sm tabular-nums">{qty}</span>
                      <button
                        type="button"
                        aria-label={`Add one ${product.name} to six-pack`}
                        disabled={isComplete}
                        onClick={() => handleAddFlavor(product.id)}
                        className="w-9 h-9 rounded-full flex items-center justify-center disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed transition-transform active:scale-90"
                        style={{
                          backgroundColor: product.palette.pillBg,
                          color: product.palette.pillText,
                        }}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live summary box */}
            <div
              className="rounded-3xl p-6 text-white space-y-4 mt-2"
              style={{ backgroundColor: palette.ink }}
            >
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between opacity-70">
                  <span>Selected cans</span>
                  <span className="tabular-nums">
                    {slots.length} of {sixPackPolicy.size}
                  </span>
                </div>
                <div className="flex justify-between opacity-70">
                  <span>Single-can value</span>
                  <span className={isComplete ? 'line-through tabular-nums' : 'tabular-nums'}>
                    {formatMoney(rawValueCents)}
                  </span>
                </div>
                {isComplete && savingsCents > 0 && (
                  <div className="flex justify-between font-semibold" style={{ color: palette.liquidCrest }}>
                    <span>Six-pack bundle savings</span>
                    <span className="tabular-nums">−{formatMoney(savingsCents)}</span>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-white/15 flex items-baseline justify-between">
                <span className="font-bold">Six-Pack Total</span>
                <span className="font-display font-extrabold text-3xl tabular-nums">
                  {isComplete
                    ? formatMoney(sixPackPolicy.bundlePriceCents)
                    : formatMoney(rawValueCents)}
                </span>
              </div>

              <button
                type="button"
                disabled={!isComplete}
                onClick={handleCommitPack}
                className="w-full h-13 rounded-full font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                style={{
                  backgroundColor: justAdded ? '#10B981' : palette.liquidCrest,
                  color: justAdded ? '#FFFFFF' : palette.ink,
                }}
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    Six-pack added to bag!
                  </>
                ) : isComplete ? (
                  <>
                    <PackagePlus className="w-4 h-4" />
                    Add Six-Pack to Bag — {formatMoney(sixPackPolicy.bundlePriceCents)}
                  </>
                ) : (
                  `Pick ${sixPackPolicy.size - slots.length} more can${
                    sixPackPolicy.size - slots.length === 1 ? '' : 's'
                  }`
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
