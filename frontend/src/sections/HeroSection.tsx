import { motion } from 'framer-motion';
import { ArrowDownRight } from 'lucide-react';
import type { BeverageProduct, FlavorId } from '../types/beverage';
import { formatMoney } from '../services/api';
import { HeroCanvas } from '../components/3d/HeroCanvas';
import { FlavorBadge } from '../components/FlavorBadge';
import { CanThumbnail } from '../components/CanThumbnail';

interface HeroSectionProps {
  products: BeverageProduct[];
  activeFlavor: BeverageProduct;
  pendingFlavor: BeverageProduct | null;
  switchVersion: number;
  singleCountInBag: number;
  headerSubmerged: boolean;
  webglSupported: boolean;
  reducedMotion: boolean;
  onSelectFlavor: (id: FlavorId) => void;
  onCommitFlavor: () => void;
  onSubmergedChange: (submerged: boolean) => void;
  onAddToBag: (id: FlavorId) => void;
  onOpenBag: () => void;
  onSplashImpact: () => void;
  onTabPop: () => void;
}

export function HeroSection({
  products,
  activeFlavor,
  pendingFlavor,
  switchVersion,
  singleCountInBag,
  headerSubmerged,
  webglSupported,
  reducedMotion,
  onSelectFlavor,
  onCommitFlavor,
  onSubmergedChange,
  onAddToBag,
  onOpenBag,
  onSplashImpact,
  onTabPop,
}: HeroSectionProps) {
  const { palette } = activeFlavor;
  const displayFlavor = headerSubmerged && pendingFlavor ? pendingFlavor : activeFlavor;

  return (
    <section
      id="hero"
      className="relative w-full min-h-[100svh] overflow-hidden flex flex-col justify-between transition-colors duration-700"
      style={{
        backgroundColor: palette.backdrop,
        color: palette.ink,
      }}
      aria-label="BIG CHILL featured beverage"
    >
      {/* Subtle bottom liquid gradient backdrop fallback for mobile / pre-WebGL paint */}
      <div
        className="absolute inset-x-0 bottom-0 h-[34%] pointer-events-none transition-all duration-700"
        style={{
          background: `linear-gradient(180deg, transparent 0%, ${palette.liquidDeep}66 55%, ${palette.liquidDeep} 100%)`,
        }}
        aria-hidden="true"
      />

      {/* Fine editorial surface grain */}
      <div className="absolute inset-0 editorial-grain pointer-events-none opacity-65" aria-hidden="true" />

      {/* Giant split display wordmark sitting behind the 3D can (glows softly through flooded liquid!) */}
      <div
        className={`hidden sm:flex absolute inset-0 items-center justify-between px-8 lg:px-10 pb-36 lg:pb-40 pointer-events-none select-none overflow-hidden transition-opacity duration-300 ${
          headerSubmerged ? 'z-[15] opacity-35' : 'z-0 opacity-100'
        }`}
        aria-hidden="true"
      >
        <motion.span
          key={`left-${displayFlavor.id}`}
          initial={reducedMotion ? false : { opacity: 0, x: -32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="font-display font-extrabold leading-[0.86] tracking-[-0.045em] text-[18vw] sm:text-[11.5vw] lg:text-[9.8vw]"
          style={{ color: headerSubmerged ? '#FFFFFF' : palette.wordmark }}
        >
          {displayFlavor.wordLeft}
        </motion.span>
        <motion.span
          key={`right-${displayFlavor.id}`}
          initial={reducedMotion ? false : { opacity: 0, x: 32 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="font-display font-extrabold leading-[0.86] tracking-[-0.045em] text-[18vw] sm:text-[11.5vw] lg:text-[9.8vw] -mt-1 sm:mt-0"
          style={{ color: headerSubmerged ? '#FFFFFF' : palette.wordmark }}
        >
          {displayFlavor.wordRight}
        </motion.span>
      </div>

      {/* Visually-accessible real heading & concise intro */}
      <div
        className={`relative z-20 pt-24 sm:pt-28 px-5 sm:px-8 lg:px-10 max-w-[1440px] w-full mx-auto flex items-start justify-between pointer-events-none transition-opacity duration-300 ${
          headerSubmerged ? 'opacity-25' : 'opacity-100'
        }`}
      >
        <div className="max-w-xs sm:max-w-sm">
          <h1 className="sr-only">BIG CHILL — {activeFlavor.name}</h1>
          <p
            className="font-mono-tech text-[10px] sm:text-[11px] uppercase tracking-[0.2em] opacity-70"
            style={{ color: palette.ink }}
          >
            Cold-Pressed Botanical Fizz · {activeFlavor.nutrition.serveTempC}°C
          </p>
          <p
            className="mt-1.5 text-xs sm:text-sm font-medium leading-snug opacity-80"
            style={{ color: palette.ink }}
          >
            Drag horizontally to spin, pull down to dunk & splash, or click the lid to crack open.
          </p>
        </div>

        <div className="hidden lg:flex items-center gap-3 pointer-events-auto">
          <a
            href="#flavors"
            className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-[0.12em] border transition-colors hover:bg-black/5"
            style={{ borderColor: `${palette.ink}35`, color: palette.ink }}
          >
            Explore Flavors
          </a>
          <a
            href="#six-pack"
            className="px-4 py-2 rounded-full text-xs font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1 transition-transform hover:scale-[1.03] active:scale-95"
            style={{ backgroundColor: palette.pillBg, color: palette.pillText }}
          >
            Build Your Six-Pack
            <ArrowDownRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Full-viewport 3D Liquid Stage */}
      <div className="absolute inset-0 z-10">
        <HeroCanvas
          flavor={activeFlavor}
          pendingFlavor={pendingFlavor}
          switchVersion={switchVersion}
          webglSupported={webglSupported}
          reducedMotion={reducedMotion}
          onCommitFlavor={onCommitFlavor}
          onSubmergedChange={onSubmergedChange}
          onSplashImpact={onSplashImpact}
          onTabPop={onTabPop}
        />
      </div>

      {/* Bottom floating controls anchored cleanly inside liquid band */}
      <div className="relative z-20 px-5 sm:px-8 lg:px-10 pb-6 sm:pb-8 max-w-[1440px] w-full mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-5 pointer-events-none">
        {/* Bottom-left: punchy tagline + circular flavor swatches */}
        <div className="space-y-3.5 pointer-events-auto max-w-sm">
          <motion.p
            key={`tag-${activeFlavor.id}`}
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="text-base sm:text-lg font-semibold leading-snug text-white drop-shadow-[0_1px_12px_rgba(0,0,0,0.32)]"
          >
            {activeFlavor.tagline}
          </motion.p>

          <div className="flex items-center gap-2.5" role="group" aria-label="Choose flavor">
            {products.map((item) => {
              const isSelected = item.id === activeFlavor.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectFlavor(item.id)}
                  aria-label={`Switch flavor to ${item.name}`}
                  aria-pressed={isSelected}
                  title={item.name}
                  className="w-11 h-11 rounded-full flex items-center justify-center transition-transform hover:scale-110 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  style={{
                    backgroundColor: item.palette.backdrop,
                    boxShadow: isSelected
                      ? `0 0 0 2.5px #FFFFFF, 0 8px 20px rgba(0,0,0,0.28)`
                      : '0 4px 12px rgba(0,0,0,0.18)',
                    opacity: isSelected ? 1 : 0.88,
                  }}
                >
                  <FlavorBadge flavorId={item.id} color={item.palette.wordmark} className="w-5 h-5" />
                </button>
              );
            })}
          </div>

          {/* Mobile/tablet primary CTAs */}
          <div className="flex lg:hidden items-center gap-2 pt-1">
            <a
              href="#flavors"
              className="px-3.5 py-2 rounded-full text-[11px] font-bold uppercase tracking-[0.1em] bg-white/18 text-white backdrop-blur-sm border border-white/30"
            >
              Explore Flavors
            </a>
            <a
              href="#six-pack"
              className="px-3.5 py-2 rounded-full text-[11px] font-bold uppercase tracking-[0.1em] bg-white text-black"
            >
              Build Six-Pack
            </a>
          </div>
        </div>

        {/* Bottom-right: volume meta + signature Add to bag pill button */}
        <div className="flex flex-col sm:items-end gap-2 pointer-events-auto">
          <p className="font-mono-tech text-[11px] tracking-wide text-white/90 drop-shadow-[0_1px_8px_rgba(0,0,0,0.3)]">
            {activeFlavor.nutrition.volumeMl} ml,{' '}
            {activeFlavor.nutrition.caffeineMg > 0
              ? `${activeFlavor.nutrition.caffeineMg} mg botanical caffeine`
              : 'no caffeine'}
          </p>

          <div className="flex items-center gap-2.5">
            {singleCountInBag > 0 && (
              <button
                type="button"
                onClick={onOpenBag}
                className="h-14 px-4 rounded-full bg-white/20 backdrop-blur-md border border-white/35 text-white font-bold text-xs uppercase tracking-wider hover:bg-white/30 transition-colors cursor-pointer"
              >
                View bag ({singleCountInBag})
              </button>
            )}

            <button
              type="button"
              onClick={() => onAddToBag(activeFlavor.id)}
              className="group relative h-14 pl-3 pr-2 rounded-full bg-white text-[#1B130E] shadow-[0_14px_34px_rgba(0,0,0,0.28)] flex items-center gap-3.5 transition-transform hover:scale-[1.03] active:scale-[0.97] cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {/* Liquid wave fill sweep matching the reference bag button state! */}
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 rounded-full pointer-events-none origin-left"
                animate={{
                  scaleX: singleCountInBag > 0 ? 1 : 0,
                }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  background: `linear-gradient(90deg, ${palette.liquidCrest} 0%, ${palette.liquidTop}88 100%)`,
                }}
              />
              {/* Subtle resting liquid wave curve behind mini can */}
              <span
                aria-hidden="true"
                className="absolute left-0 top-0 bottom-0 w-11 opacity-45 pointer-events-none"
                style={{
                  background: `radial-gradient(circle at 20% 70%, ${palette.liquidTop} 0%, transparent 72%)`,
                }}
              />
              <span
                className={`relative z-10 w-7 -mt-3 -mb-1 shrink-0 transition-transform duration-300 ${
                  singleCountInBag > 0 ? '-rotate-12 -translate-y-0.5' : 'group-hover:-rotate-6 group-hover:-translate-y-1'
                }`}
              >
                <CanThumbnail flavor={activeFlavor} className="w-full h-auto drop-shadow-md" />
              </span>
              <span className="relative z-10 font-bold text-sm whitespace-nowrap pr-1">
                {singleCountInBag > 0 ? 'In your bag' : 'Add to bag'}
              </span>
              <span
                className="relative z-10 h-10 px-4 rounded-full text-sm font-extrabold flex items-center justify-center tabular-nums transition-colors duration-500"
                style={{ backgroundColor: palette.pillBg, color: palette.pillText }}
              >
                {singleCountInBag > 0 ? `×${singleCountInBag}` : formatMoney(activeFlavor.priceCents)}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
