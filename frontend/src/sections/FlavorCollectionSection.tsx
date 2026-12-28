import { Plus, Sparkles } from 'lucide-react';
import type { BeverageProduct, FlavorId } from '../types/beverage';
import { formatMoney } from '../services/api';
import { CanThumbnail } from '../components/CanThumbnail';
import { FlavorBadge } from '../components/FlavorBadge';

interface FlavorCollectionSectionProps {
  products: BeverageProduct[];
  activeFlavorId: FlavorId;
  getSingleCount: (flavorId: FlavorId) => number;
  onSelectFlavor: (id: FlavorId, scrollToHero?: boolean) => void;
  onAddToBag: (id: FlavorId) => void;
}

export function FlavorCollectionSection({
  products,
  activeFlavorId,
  getSingleCount,
  onSelectFlavor,
  onAddToBag,
}: FlavorCollectionSectionProps) {
  return (
    <section
      id="flavors"
      className="relative py-24 sm:py-32 px-5 sm:px-8 lg:px-10 max-w-[1440px] mx-auto"
      aria-labelledby="flavors-heading"
    >
      <div data-bc-reveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
        <div>
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] opacity-60 mb-3">
            The Lineup · 04 Cold-Pressed Editions
          </p>
          <h2
            id="flavors-heading"
            className="font-display font-extrabold text-4xl sm:text-6xl tracking-[-0.04em] leading-[0.95]"
          >
            Pick your mood.
            <br />
            Flood the room.
          </h2>
        </div>

        <p className="text-sm sm:text-base max-w-sm leading-relaxed opacity-75">
          Four sharp botanical recipes canned in recyclable aluminum. Select any flavor to splash it across the entire site in 3D.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
        {products.map((product) => {
          const isCurrent = product.id === activeFlavorId;
          const count = getSingleCount(product.id);
          return (
            <article
              key={product.id}
              data-bc-reveal
              className="group relative flex flex-col justify-between rounded-[28px] p-6 transition-all duration-300 border"
              style={{
                backgroundColor: product.palette.backdrop,
                borderColor: isCurrent ? product.palette.wordmark : `${product.palette.ink}14`,
                boxShadow: isCurrent
                  ? `0 20px 44px -18px ${product.palette.wordmark}66`
                  : 'none',
                color: product.palette.ink,
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-5">
                  <span
                    className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.14em] px-2.5 py-1 rounded-full"
                    style={{
                      backgroundColor: `${product.palette.wordmark}1A`,
                      color: product.palette.ink,
                    }}
                  >
                    <FlavorBadge flavorId={product.id} color={product.palette.wordmark} className="w-3.5 h-3.5" />
                    {product.accentLabel}
                  </span>

                  {product.isLimited && (
                    <span
                      className="inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-wider font-medium"
                      style={{ color: product.palette.wordmark }}
                    >
                      <Sparkles className="w-3 h-3" />
                      Limited Drop
                    </span>
                  )}
                </div>

                {/* Clickable visual stage */}
                <button
                  type="button"
                  onClick={() => onSelectFlavor(product.id, true)}
                  aria-label={`Preview ${product.name} in 3D`}
                  className="w-full py-6 rounded-2xl flex items-center justify-center relative overflow-hidden cursor-pointer transition-colors"
                  style={{
                    background: `linear-gradient(180deg, transparent 52%, ${product.palette.liquidTop}2E 100%)`,
                  }}
                >
                  <CanThumbnail
                    flavor={product}
                    className="w-28 h-auto drop-shadow-xl transition-transform duration-500 ease-out group-hover:-translate-y-2.5 group-hover:-rotate-3"
                  />
                </button>

                <div className="mt-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display font-extrabold text-2xl tracking-[-0.03em]">
                      {product.name}
                    </h3>
                    <span className="font-bold text-base tabular-nums">
                      {formatMoney(product.priceCents)}
                    </span>
                  </div>
                  <p className="text-sm mt-2 leading-relaxed opacity-75">
                    {product.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {product.tastingNotes.map((note) => (
                    <span
                      key={note}
                      className="text-[11px] font-medium px-2.5 py-1 rounded-full"
                      style={{ backgroundColor: `${product.palette.ink}0C` }}
                    >
                      {note}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-6 pt-4 border-t flex items-center justify-between gap-2" style={{ borderColor: `${product.palette.ink}14` }}>
                <button
                  type="button"
                  onClick={() => onSelectFlavor(product.id, true)}
                  className="text-xs font-bold uppercase tracking-[0.1em] underline underline-offset-4 cursor-pointer hover:opacity-70 transition-opacity"
                >
                  {isCurrent ? 'Active Stage' : 'Preview 3D'}
                </button>

                <button
                  type="button"
                  onClick={() => onAddToBag(product.id)}
                  className="h-10 px-4 rounded-full text-xs font-bold flex items-center gap-1.5 transition-transform active:scale-95 hover:scale-[1.03] cursor-pointer"
                  style={{
                    backgroundColor: product.palette.pillBg,
                    color: product.palette.pillText,
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  {count > 0 ? `Add (${count})` : 'Add to bag'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
