import { ArrowUp, ArrowUpRight } from 'lucide-react';
import type { BeverageProduct } from '../types/beverage';
import { BrandLogo } from '../components/BrandLogo';

interface ClosingCtaFooterProps {
  activeFlavor: BeverageProduct;
  onOpenBag: () => void;
}

const SOCIAL_LINKS = [
  { label: 'Instagram (placeholder)', href: '#footer-social-instagram' },
  { label: 'TikTok (placeholder)', href: '#footer-social-tiktok' },
  { label: 'YouTube (placeholder)', href: '#footer-social-youtube' },
];

export function ClosingCtaFooter({ activeFlavor, onOpenBag }: ClosingCtaFooterProps) {
  const { palette } = activeFlavor;

  return (
    <footer
      className="relative text-white overflow-hidden transition-colors duration-700"
      style={{
        background: `linear-gradient(180deg, ${palette.liquidDeep} 0%, ${palette.ink} 100%)`,
      }}
    >
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 pt-24 pb-12">
        {/* Closing Hero CTA */}
        <div data-bc-reveal className="text-center max-w-4xl mx-auto space-y-6 pb-20 border-b border-white/15">
          <BrandLogo className="w-20 h-20 sm:w-24 sm:h-24 mx-auto drop-shadow-[0_12px_32px_rgba(14,165,233,0.42)]" />
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.26em] text-white/65">
            Stay Frosty · Grab Your Crate
          </p>
          <h2 className="font-display font-extrabold text-[13vw] sm:text-8xl lg:text-[7.5rem] leading-[0.88] tracking-[-0.045em]">
            BIG CHILL
          </h2>
          <p className="text-base sm:text-lg text-white/80 max-w-xl mx-auto leading-relaxed">
            Ready to crack something brighter? Explore all four botanical editions or pack your own chilled six-pack today.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="#flavors"
              className="h-12 px-7 rounded-full border border-white/35 text-white font-bold text-sm inline-flex items-center gap-2 hover:bg-white/10 transition-colors"
            >
              Explore Flavors
            </a>
            <a
              href="#six-pack"
              className="h-12 px-7 rounded-full font-bold text-sm inline-flex items-center gap-2 transition-transform hover:scale-[1.03] active:scale-95"
              style={{ backgroundColor: palette.liquidCrest, color: palette.ink }}
            >
              Build a Six-Pack
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Footer links row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 py-12 text-sm">
          <div className="col-span-2 md:col-span-1 space-y-2.5">
            <p className="font-display font-extrabold text-xl tracking-[-0.03em] flex items-center gap-2.5">
              <BrandLogo className="w-8 h-8" />
              BIG CHILL
            </p>
            <p className="text-white/65 leading-relaxed max-w-[240px]">
              Cold-pressed botanical sparkling beverages engineered for loud, crisp refreshment.
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/50">
              Explore
            </h3>
            <ul className="space-y-2 text-white/80">
              <li>
                <a href="#flavors" className="hover:text-white transition-colors">
                  Flavors
                </a>
              </li>
              <li>
                <a href="#experience" className="hover:text-white transition-colors">
                  Craft 3D Dive
                </a>
              </li>
              <li>
                <a href="#lab" className="hover:text-white transition-colors">
                  Interactive Can Lab
                </a>
              </li>
              <li>
                <a href="#six-pack" className="hover:text-white transition-colors">
                  Six-Pack Builder
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/50">
              Company
            </h3>
            <ul className="space-y-2 text-white/80">
              <li>
                <a href="#story" className="hover:text-white transition-colors">
                  Our Story
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenBag}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Shopping Bag
                </button>
              </li>
              <li>
                <a href="#hero" className="hover:text-white transition-colors">
                  Back to top
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-white/50">
              Social (Placeholders)
            </h3>
            <ul className="space-y-2 text-white/75">
              {SOCIAL_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    onClick={(e) => e.preventDefault()}
                    aria-label={`${link.label} — destination not yet configured`}
                    title="Placeholder destination — configure official social URL before launch"
                    className="hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-white/12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/55">
          <p>© {new Date().getFullYear()} BIG CHILL Beverage Co. Original demo storefront.</p>
          <a
            href="#hero"
            aria-label="Scroll back to top"
            className="inline-flex items-center gap-1.5 text-white/75 hover:text-white transition-colors"
          >
            Back to top
            <ArrowUp className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </footer>
  );
}
