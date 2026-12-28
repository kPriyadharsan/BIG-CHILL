import { useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from '../animations/scrollChoreography';
import type { BeverageProduct } from '../types/beverage';
import { DiveCanvas } from '../components/3d/DiveCanvas';
import { useInViewport } from '../hooks/useInViewport';

interface LiquidExperienceSectionProps {
  flavor: BeverageProduct;
  webglSupported: boolean;
  reducedMotion: boolean;
}

const CHAPTERS = [
  {
    index: '01',
    title: 'Dropped straight into cold press.',
    body: 'Every batch meets crisp mountain water at 2°C — locking volatile citrus oils and bright botanical aroma before a single bubble escapes.',
  },
  {
    index: '02',
    title: 'Zero syrups. Full liquid lift.',
    body: 'Real pressed juice, whole-leaf steeping, and mineral salt create natural body without heavy sugar or fake aftertaste.',
  },
  {
    index: '03',
    title: 'Micro-carbonation engineered to bite.',
    body: 'Higher dissolved CO₂ in a tighter bubble grain delivers an unmistakable first-sip snap from top rim to last drop.',
  },
];

export function LiquidExperienceSection({
  flavor,
  webglSupported,
  reducedMotion,
}: LiquidExperienceSectionProps) {
  const wrapperRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const [activeChapter, setActiveChapter] = useState(0);
  const inView = useInViewport(wrapperRef, '300px 0px');

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || reducedMotion) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        const idx = Math.min(2, Math.floor(self.progress * 3));
        setActiveChapter((prev) => (prev === idx ? prev : idx));
      },
    });

    return () => trigger.kill();
  }, [reducedMotion]);

  const { palette } = flavor;

  return (
    <section
      id="experience"
      ref={wrapperRef}
      className="relative w-full min-h-[175vh] lg:min-h-[210vh] text-white transition-colors duration-700"
      style={{
        background: `linear-gradient(180deg, ${palette.liquidDeep} 0%, ${palette.ink} 100%)`,
      }}
      aria-label="Signature 3D liquid experience"
    >
      {/* Subtle sticky atmospheric radial glow */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col lg:flex-row items-center justify-center px-5 sm:px-10 lg:px-16">
        <div
          className="absolute inset-0 pointer-events-none opacity-55"
          style={{
            background: `radial-gradient(circle at 60% 48%, ${palette.liquidTop} 0%, transparent 58%)`,
          }}
          aria-hidden="true"
        />

        {/* Editorial chapters left column */}
        <div className="relative z-20 w-full lg:w-[44%] max-w-xl pt-20 lg:pt-0 space-y-6">
          <p className="font-mono-tech text-[11px] uppercase tracking-[0.24em] text-white/65">
            Signature Pour · Scroll to Dive
          </p>

          <div className="space-y-4">
            {CHAPTERS.map((chapter, idx) => {
              const isActive = reducedMotion || activeChapter === idx;
              return (
                <div
                  key={chapter.index}
                  className={`transition-all duration-500 pl-5 border-l-2 ${
                    isActive ? 'opacity-100 translate-x-0' : 'opacity-35 translate-x-1'
                  }`}
                  style={{
                    borderColor: isActive ? palette.liquidCrest : 'rgba(255,255,255,0.18)',
                  }}
                >
                  <div className="flex items-baseline gap-3">
                    <span
                      className="font-mono-tech text-xs font-medium"
                      style={{ color: palette.liquidCrest }}
                    >
                      {chapter.index}
                    </span>
                    <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-[-0.03em] leading-tight">
                      {chapter.title}
                    </h2>
                  </div>
                  {isActive && (
                    <p className="mt-2 text-sm sm:text-base text-white/80 leading-relaxed max-w-md">
                      {chapter.body}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-6 pt-2 text-xs font-mono-tech uppercase tracking-wider text-white/75">
            <span>{flavor.nutrition.calories} cal</span>
            <span>·</span>
            <span>{flavor.nutrition.sugarG}g natural sugar</span>
            <span>·</span>
            <span>{flavor.nutrition.fizzLevel} fizz</span>
          </div>
        </div>

        {/* Sticky 3D Dive stage right column */}
        <div className="relative z-10 w-full lg:w-[56%] h-[46svh] sm:h-[58svh] lg:h-[82svh] mt-4 lg:mt-0">
          {inView && (
            <DiveCanvas
              flavor={flavor}
              scrollProgressRef={progressRef}
              webglSupported={webglSupported}
              reducedMotion={reducedMotion}
            />
          )}
        </div>
      </div>
    </section>
  );
}
