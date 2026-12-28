import { useEffect, useRef, useState } from 'react';
import { Hand, RotateCw, Sparkles, Wind } from 'lucide-react';
import type { BeverageProduct, FlavorId } from '../types/beverage';
import { StudioLabCanvas } from '../components/3d/StudioLabCanvas';
import { FlavorBadge } from '../components/FlavorBadge';
import { useInViewport } from '../hooks/useInViewport';

interface ProductLabSectionProps {
  products: BeverageProduct[];
  activeFlavor: BeverageProduct;
  webglSupported: boolean;
  reducedMotion: boolean;
  onSelectFlavor: (id: FlavorId) => void;
  onCanOpenSound: () => void;
  onShakeSound: () => void;
}

export function ProductLabSection({
  products,
  activeFlavor,
  webglSupported,
  reducedMotion,
  onSelectFlavor,
  onCanOpenSound,
  onShakeSound,
}: ProductLabSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const shakePulseRef = useRef(0);
  const sprayBurstRef = useRef(99);
  const [isOpen, setIsOpen] = useState(false);
  const [pressure, setPressure] = useState(28);
  const inView = useInViewport(sectionRef, '280px 0px');

  // Reset tab state when flavor changes
  useEffect(() => {
    setIsOpen(false);
    sprayBurstRef.current = 99;
    setPressure(28);
  }, [activeFlavor.id]);

  // Gradually let carbonation settle if not opened
  useEffect(() => {
    if (isOpen || pressure <= 28) return;
    const id = window.setInterval(() => {
      setPressure((prev) => Math.max(28, prev - 1));
    }, 650);
    return () => window.clearInterval(id);
  }, [isOpen, pressure]);

  const handleShake = () => {
    shakePulseRef.current = 1.0;
    onShakeSound();
    setPressure((prev) => Math.min(100, prev + 22));
  };

  const handleToggleOpen = () => {
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        sprayBurstRef.current = 0;
        onCanOpenSound();
        setPressure(14);
      } else {
        sprayBurstRef.current = 99;
      }
      return next;
    });
  };

  const { palette } = activeFlavor;

  return (
    <section
      id="lab"
      ref={sectionRef}
      className="relative py-24 sm:py-32 px-5 sm:px-8 lg:px-10 max-w-[1440px] mx-auto"
      aria-labelledby="lab-heading"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
        {/* Left: Interactive 360° Studio Can Stage */}
        <div
          data-bc-reveal
          className="lg:col-span-7 relative rounded-[36px] overflow-hidden border h-[440px] sm:h-[540px] transition-colors duration-700"
          style={{
            background: `radial-gradient(circle at 50% 42%, #FFFFFF 0%, ${palette.liquidTop}24 65%, ${palette.liquidTop}42 100%)`,
            borderColor: `${palette.ink}14`,
          }}
        >
          {/* Floating subtle interaction hint */}
          <div className="absolute top-5 left-5 z-10 flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-widest px-3 py-1.5 rounded-full bg-white/75 backdrop-blur-sm border border-black/8">
            <RotateCw className="w-3.5 h-3.5" />
            Drag 360° · Click lid to crack
          </div>

          {/* Fizz Pressure Meter Pill */}
          <div className="absolute top-5 right-5 z-10 flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/75 backdrop-blur-sm border border-black/8">
            <span className="font-mono-tech text-[10px] uppercase tracking-wider opacity-70">
              Fizz
            </span>
            <div className="w-20 h-2 rounded-full bg-black/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${pressure}%`,
                  backgroundColor: pressure > 75 ? '#E11D48' : palette.wordmark,
                }}
              />
            </div>
            <span className="font-mono-tech text-[10px] font-bold tabular-nums w-8 text-right">
              {pressure}%
            </span>
          </div>

          {inView && (
            <StudioLabCanvas
              flavor={activeFlavor}
              isOpen={isOpen}
              shakePulseRef={shakePulseRef}
              sprayBurstRef={sprayBurstRef}
              fizzPressure={pressure}
              webglSupported={webglSupported}
              reducedMotion={reducedMotion}
              onTabToggle={handleToggleOpen}
            />
          )}

          {/* Direct interactive buttons anchored inside bottom of stage */}
          <div className="absolute bottom-5 inset-x-5 z-10 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleShake}
              className="h-11 px-5 rounded-full bg-white text-black font-bold text-xs uppercase tracking-[0.1em] shadow-md flex items-center gap-2 hover:scale-[1.04] active:scale-95 transition-transform cursor-pointer border border-black/10"
            >
              <Hand className="w-4 h-4" />
              Shake Can
            </button>
            <button
              type="button"
              onClick={handleToggleOpen}
              className="h-11 px-5 rounded-full font-bold text-xs uppercase tracking-[0.1em] shadow-md flex items-center gap-2 hover:scale-[1.04] active:scale-95 transition-transform cursor-pointer"
              style={{ backgroundColor: palette.pillBg, color: palette.pillText }}
            >
              <Wind className="w-4 h-4" />
              {isOpen ? 'Close Tab' : 'Pop Open Tab'}
            </button>
          </div>
        </div>

        {/* Right: Editorial specs & flavor toggle */}
        <div data-bc-reveal className="lg:col-span-5 space-y-7">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.22em] opacity-60 mb-3">
              Interactive Can Lab
            </p>
            <h2
              id="lab-heading"
              className="font-display font-extrabold text-4xl sm:text-5xl tracking-[-0.04em] leading-[0.96]"
            >
              Spin it.
              <br />
              Shake it.
              <br />
              Crack it open.
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed opacity-75">
              Rotate the 330 ml brushed aluminum vessel to inspect the back ingredient panel and condensation beads. Charge carbonation pressure with a shake, then click the tab to release a chilled citrus spray.
            </p>
          </div>

          {/* Mini flavor swapper */}
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-widest opacity-55 mb-2.5">
              Swap Lab Can
            </p>
            <div className="flex flex-wrap gap-2">
              {products.map((item) => {
                const active = item.id === activeFlavor.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectFlavor(item.id)}
                    className="h-10 px-3.5 rounded-full text-xs font-bold flex items-center gap-2 border transition-all cursor-pointer"
                    style={{
                      backgroundColor: active ? item.palette.pillBg : 'transparent',
                      color: active ? item.palette.pillText : palette.ink,
                      borderColor: active ? item.palette.pillBg : `${palette.ink}22`,
                    }}
                  >
                    <FlavorBadge
                      flavorId={item.id}
                      color={active ? item.palette.liquidCrest : item.palette.wordmark}
                      className="w-3.5 h-3.5"
                    />
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Botanical specs grid */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              { label: 'Serve Temp', value: `${activeFlavor.nutrition.serveTempC}°C Ice Cold` },
              { label: 'Carbonation', value: `${activeFlavor.nutrition.fizzLevel} Grain` },
              { label: 'Calories', value: `${activeFlavor.nutrition.calories} kcal / can` },
              {
                label: 'Energy',
                value:
                  activeFlavor.nutrition.caffeineMg > 0
                    ? `${activeFlavor.nutrition.caffeineMg} mg natural`
                    : 'Zero caffeine',
              },
            ].map((spec) => (
              <div
                key={spec.label}
                className="p-4 rounded-2xl border"
                style={{ borderColor: `${palette.ink}14`, backgroundColor: `${palette.wordmark}0A` }}
              >
                <p className="font-mono-tech text-[10px] uppercase tracking-widest opacity-55">
                  {spec.label}
                </p>
                <p className="font-display font-bold text-lg mt-1 tracking-[-0.02em]">
                  {spec.value}
                </p>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 text-xs opacity-70">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5" style={{ color: palette.wordmark }} />
            <p>
              <strong>Botanicals:</strong> {activeFlavor.botanicals.join(' · ')}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
