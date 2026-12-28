import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Minus, Package, Plus, Sparkles, Trash2, X } from 'lucide-react';
import type {
  BeverageProduct,
  CartEntry,
  FlavorId,
  OrderRecord,
  SixPackBundlePolicy,
} from '../types/beverage';
import { formatMoney, submitOrder } from '../services/api';
import { CanThumbnail } from './CanThumbnail';
import { BrandLogo } from './BrandLogo';

interface BagDrawerProps {
  open: boolean;
  onClose: () => void;
  activeFlavor: BeverageProduct;
  products: BeverageProduct[];
  sixPackPolicy: SixPackBundlePolicy;
  entries: CartEntry[];
  summary: {
    totalCans: number;
    singleCansCount: number;
    sixPacksCount: number;
    subtotalCents: number;
    savingsCents: number;
    singleTraySlots: FlavorId[];
    isEmpty: boolean;
  };
  onSetSingleQty: (flavorId: FlavorId, qty: number) => void;
  onUpdateEntryQty: (key: string, delta: number) => void;
  onRemoveEntry: (key: string) => void;
  onClearCart: () => void;
  onPackSinglesToSixPack: () => void;
  apiSource: 'live-api' | 'fallback';
}

export function BagDrawer({
  open,
  onClose,
  activeFlavor,
  products,
  sixPackPolicy,
  entries,
  summary,
  onSetSingleQty,
  onUpdateEntryQty,
  onRemoveEntry,
  onClearCart,
  onPackSinglesToSixPack,
  apiSource,
}: BagDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'done'>('bag');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<OrderRecord | null>(null);

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const sixPackEntries = useMemo(
    () => entries.filter((e) => e.kind === 'six-pack'),
    [entries]
  );

  const getSingleQty = (flavorId: FlavorId) => {
    const found = entries.find((e) => e.kind === 'single' && e.flavorId === flavorId);
    return found ? found.quantity : 0;
  };

  const remainingForTray = Math.max(0, 6 - summary.singleTraySlots.length);

  const handleClose = () => {
    setError(null);
    if (step === 'done') {
      setStep('bag');
    }
    onClose();
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payloadItems = entries.map((entry) =>
        entry.kind === 'single'
          ? { kind: 'single' as const, flavorId: entry.flavorId, quantity: entry.quantity }
          : { kind: 'six-pack' as const, quantity: entry.quantity, slots: entry.slots }
      );

      const { order } = await submitOrder({
        customer: name.trim() && email.trim() ? { name: name.trim(), email: email.trim(), note: note.trim() || undefined } : undefined,
        items: payloadItems,
      });

      setReceipt(order);
      onClearCart();
      setStep('done');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit demo order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
          />

          {/* Drawer panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
            className="relative w-full max-w-[430px] h-full bg-[#FCF8F0] text-[#1F1712] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 pt-6 pb-4 flex items-center justify-between border-b border-black/8">
              <div className="flex items-center gap-3">
                <BrandLogo className="w-9 h-9" />
                <div>
                  <h2 className="font-display font-extrabold text-2xl tracking-[-0.03em] leading-none">
                    Your bag
                  </h2>
                  <p className="text-xs font-mono-tech uppercase tracking-wider text-black/50 mt-1">
                    {apiSource === 'live-api' ? 'API Connected' : 'Local Preview Mode'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close shopping bag"
                className="w-9 h-9 rounded-full border border-black/15 flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {step === 'done' && receipt ? (
                <div className="py-10 space-y-5">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-display font-extrabold text-3xl tracking-[-0.03em]">
                      Thank you.
                    </h3>
                    <p className="text-sm text-black/70 mt-2 leading-relaxed">
                      Order <span className="font-mono-tech font-semibold text-black">{receipt.orderId}</span>{' '}
                      validated — {receipt.totalCans} cold cans packed on ice in our mock demo queue.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-black/[0.04] p-4 space-y-2 text-sm">
                    {receipt.lines.map((line, i) => (
                      <div key={i} className="flex justify-between gap-2">
                        <span className="text-black/80">
                          {line.quantity}× {line.label}
                        </span>
                        <span className="font-semibold">{formatMoney(line.lineTotalCents, receipt.currency)}</span>
                      </div>
                    ))}
                    {receipt.discountCents > 0 && (
                      <div className="flex justify-between gap-2 text-emerald-700 text-xs pt-1 border-t border-black/10">
                        <span>Six-pack bundle savings</span>
                        <span>−{formatMoney(receipt.discountCents, receipt.currency)}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2 pt-2 border-t border-black/10 font-bold">
                      <span>Total</span>
                      <span>{formatMoney(receipt.totalCents, receipt.currency)}</span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-black/55 bg-amber-50 border border-amber-200/80 rounded-xl p-3">
                    {receipt.notice}
                  </p>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full py-3.5 rounded-full font-bold text-sm cursor-pointer transition-transform active:scale-[0.99]"
                    style={{
                      backgroundColor: activeFlavor.palette.pillBg,
                      color: activeFlavor.palette.pillText,
                    }}
                  >
                    Back to the drinks
                  </button>
                </div>
              ) : step === 'checkout' ? (
                <form id="bc-checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-bold text-xl tracking-[-0.02em]">
                      Demo checkout
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setStep('bag');
                      }}
                      className="text-xs font-semibold underline cursor-pointer text-black/65 hover:text-black"
                    >
                      Edit bag
                    </button>
                  </div>

                  <p className="text-xs text-black/60 leading-relaxed bg-black/[0.04] rounded-xl p-3">
                    Submits your order to <code className="font-mono-tech">POST /api/orders</code> for server-side validation and pricing recalculation. No payment card is collected or charged.
                  </p>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-black/60 mb-1.5" htmlFor="bc-name">
                      Full name
                    </label>
                    <input
                      id="bc-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-black/15 text-sm focus:outline-none focus:border-black/45"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-black/60 mb-1.5" htmlFor="bc-email">
                      Email address
                    </label>
                    <input
                      id="bc-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-black/15 text-sm focus:outline-none focus:border-black/45"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-black/60 mb-1.5" htmlFor="bc-note">
                      Delivery note (optional)
                    </label>
                    <textarea
                      id="bc-note"
                      rows={2}
                      maxLength={300}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Leave on shaded porch..."
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-black/15 text-sm resize-none focus:outline-none focus:border-black/45"
                    />
                  </div>

                  {error && (
                    <div className="flex items-start gap-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 p-3 text-xs">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}
                </form>
              ) : (
                <>
                  {/* Reference-inspired 2x3 mini six-pack progress tray */}
                  <div className="flex items-center justify-between gap-4 pb-5 border-b border-black/8">
                    <div className="grid grid-cols-3 gap-2">
                      {Array.from({ length: 6 }, (_, i) => {
                        const slotFlavorId = summary.singleTraySlots[i];
                        const slotProduct = slotFlavorId ? productMap.get(slotFlavorId) : null;
                        return (
                          <div
                            key={i}
                            className="w-10 h-10 rounded-full flex items-center justify-center transition-all"
                            style={{
                              border: slotProduct
                                ? `2px solid ${slotProduct.palette.wordmark}`
                                : '1.5px dashed rgba(31,23,18,0.22)',
                              backgroundColor: slotProduct
                                ? `${slotProduct.palette.canPrimary}24`
                                : 'transparent',
                            }}
                          >
                            {slotProduct && (
                              <CanThumbnail flavor={slotProduct} className="w-4 h-auto" />
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-right flex-1">
                      {remainingForTray > 0 ? (
                        <>
                          <p className="font-bold text-sm text-black">
                            Fill the pack, {remainingForTray} more
                          </p>
                          <p className="text-xs text-black/55 mt-0.5">
                            Bundle 6 cans for {formatMoney(sixPackPolicy.bundlePriceCents)}
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="font-bold text-sm text-emerald-700 flex items-center justify-end gap-1">
                            <Sparkles className="w-3.5 h-3.5" />
                            6 single cans ready!
                          </p>
                          <button
                            type="button"
                            onClick={onPackSinglesToSixPack}
                            className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer"
                          >
                            <Package className="w-3 h-3" />
                            Bundle as Six-Pack
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Empty state hint if zero items */}
                  {summary.isEmpty && (
                    <div className="py-3 px-4 rounded-2xl bg-black/[0.035] text-sm text-black/65">
                      Your bag is empty — tap <strong>+</strong> below to chill a single can, or build a custom six-pack.
                    </div>
                  )}

                  {/* Single flavor rows (always accessible like reference!) */}
                  <div className="space-y-3">
                    {products.map((product) => {
                      const qty = getSingleQty(product.id);
                      return (
                        <div
                          key={product.id}
                          className="flex items-center justify-between gap-3 py-1.5"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <CanThumbnail flavor={product} className="w-6 h-auto shrink-0" />
                            <div className="min-w-0">
                              <p className="font-bold text-sm truncate">{product.name}</p>
                              <p className="text-xs text-black/50">
                                {formatMoney(product.priceCents)} · {product.nutrition.volumeMl} ml
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`Remove one ${product.name}`}
                              disabled={qty === 0}
                              onClick={() => onSetSingleQty(product.id, qty - 1)}
                              className="w-8 h-8 rounded-full border border-black/15 flex items-center justify-center disabled:opacity-30 hover:bg-black/5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-5 text-center text-sm font-bold tabular-nums">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Add one ${product.name}`}
                              onClick={() => onSetSingleQty(product.id, qty + 1)}
                              className="w-8 h-8 rounded-full border border-black/15 flex items-center justify-center hover:bg-black/5 transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Completed custom six-packs */}
                  {sixPackEntries.length > 0 && (
                    <div className="pt-4 border-t border-black/8 space-y-3">
                      <h3 className="font-mono-tech text-[11px] uppercase tracking-widest text-black/55">
                        Custom Six-Packs
                      </h3>
                      {sixPackEntries.map((pack) => {
                        if (pack.kind !== 'six-pack') return null;
                        const counts: Record<string, number> = {};
                        pack.slots.forEach((fid) => {
                          counts[fid] = (counts[fid] ?? 0) + 1;
                        });
                        const desc = Object.entries(counts)
                          .map(([fid, c]) => `${c}× ${productMap.get(fid as FlavorId)?.name ?? fid}`)
                          .join(', ');

                        return (
                          <div
                            key={pack.key}
                            className="p-3.5 rounded-2xl bg-white border border-black/10 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-bold text-sm flex items-center gap-1.5">
                                  <Package className="w-3.5 h-3.5" />
                                  {sixPackPolicy.label}
                                </p>
                                <p className="text-xs text-black/60 mt-0.5 leading-snug">
                                  {desc}
                                </p>
                              </div>
                              <button
                                type="button"
                                aria-label="Remove six-pack"
                                onClick={() => onRemoveEntry(pack.key)}
                                className="text-black/40 hover:text-rose-600 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1">
                                {pack.slots.map((fid, idx) => (
                                  <span
                                    key={idx}
                                    className="w-4 h-4 rounded-full border border-white shadow-sm"
                                    style={{
                                      backgroundColor:
                                        productMap.get(fid)?.palette.canPrimary ?? '#ccc',
                                    }}
                                  />
                                ))}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  aria-label="Decrease six-pack quantity"
                                  onClick={() => onUpdateEntryQty(pack.key, -1)}
                                  className="w-7 h-7 rounded-full border border-black/15 flex items-center justify-center hover:bg-black/5 cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="text-xs font-bold tabular-nums w-4 text-center">
                                  {pack.quantity}
                                </span>
                                <button
                                  type="button"
                                  aria-label="Increase six-pack quantity"
                                  onClick={() => onUpdateEntryQty(pack.key, 1)}
                                  className="w-7 h-7 rounded-full border border-black/15 flex items-center justify-center hover:bg-black/5 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                                <span className="text-sm font-bold ml-1">
                                  {formatMoney(sixPackPolicy.bundlePriceCents * pack.quantity)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer totals + action */}
            {step !== 'done' && (
              <div className="px-6 py-5 border-t border-black/10 bg-[#FAF5E9] space-y-3">
                <div className="flex items-baseline justify-between text-xs text-black/60">
                  <span>
                    {summary.singleCansCount > 0
                      ? `${summary.singleCansCount} single can${summary.singleCansCount === 1 ? '' : 's'}`
                      : ''}
                    {summary.singleCansCount > 0 && summary.sixPacksCount > 0 ? ' + ' : ''}
                    {summary.sixPacksCount > 0
                      ? `${summary.sixPacksCount} six-pack${summary.sixPacksCount === 1 ? '' : 's'}`
                      : ''}
                    {summary.isEmpty ? '0 cans selected' : ''}
                  </span>
                  {summary.savingsCents > 0 && (
                    <span className="text-emerald-700 font-semibold">
                      Saving {formatMoney(summary.savingsCents)}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="font-bold text-base">Total</span>
                  <span className="font-display font-extrabold text-2xl tabular-nums">
                    {formatMoney(summary.subtotalCents)}
                  </span>
                </div>

                {step === 'bag' ? (
                  <button
                    type="button"
                    disabled={summary.isEmpty}
                    onClick={() => setStep('checkout')}
                    className="w-full py-3.5 rounded-full font-bold text-sm transition-transform active:scale-[0.99] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                    style={{
                      backgroundColor: activeFlavor.palette.pillBg,
                      color: activeFlavor.palette.pillText,
                    }}
                  >
                    Place order
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="bc-checkout-form"
                    disabled={submitting || summary.isEmpty}
                    className="w-full py-3.5 rounded-full font-bold text-sm transition-transform active:scale-[0.99] disabled:opacity-50 cursor-pointer"
                    style={{
                      backgroundColor: activeFlavor.palette.pillBg,
                      color: activeFlavor.palette.pillText,
                    }}
                  >
                    {submitting ? 'Validating order…' : 'Confirm demo order'}
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
