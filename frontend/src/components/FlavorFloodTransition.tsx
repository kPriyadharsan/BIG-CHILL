import { AnimatePresence, motion } from 'framer-motion';
import type { BeverageProduct } from '../types/beverage';

interface FlavorFloodTransitionProps {
  flavor: BeverageProduct | null;
  activeKey: number;
  reducedMotion: boolean;
}

/**
 * Full-screen liquid wave flood curtain triggered when switching flavors.
 * Sweeps up from the bottom edge, flashes ghosted flavor display typography
 * and bubbles, then clears upward to reveal the fresh 3D plunge scene.
 */
export function FlavorFloodTransition({
  flavor,
  activeKey,
  reducedMotion,
}: FlavorFloodTransitionProps) {
  if (!flavor || reducedMotion) return null;

  return (
    <AnimatePresence>
      {activeKey > 0 && (
        <motion.div
          key={activeKey}
          initial={{ y: '108%' }}
          animate={{ y: ['108%', '0%', '-108%'] }}
          transition={{
            duration: 0.78,
            times: [0, 0.44, 1],
            ease: [0.65, 0, 0.35, 1],
          }}
          className="fixed inset-0 z-50 pointer-events-none overflow-hidden flex items-center justify-center"
          style={{
            background: `linear-gradient(180deg, ${flavor.palette.liquidTop} 0%, ${flavor.palette.liquidDeep} 100%)`,
          }}
          aria-hidden="true"
        >
          {/* Decorative top wave lip */}
          <svg
            viewBox="0 0 1440 80"
            preserveAspectRatio="none"
            className="absolute -top-12 left-0 w-full h-16"
          >
            <path
              d="M0,40 C240,0 480,80 720,40 C960,0 1200,80 1440,40 L1440,80 L0,80 Z"
              fill={flavor.palette.liquidTop}
            />
          </svg>

          {/* Ghosted giant display words */}
          <div className="flex items-center justify-between w-full px-8 sm:px-16 select-none opacity-25">
            <span className="font-display font-extrabold text-[14vw] leading-none tracking-[-0.04em] text-white">
              {flavor.wordLeft}
            </span>
            <span className="font-display font-extrabold text-[14vw] leading-none tracking-[-0.04em] text-white">
              {flavor.wordRight}
            </span>
          </div>

          {/* Crisp micro-bubbles */}
          {[
            { left: '14%', top: '30%', size: 12 },
            { left: '28%', top: '65%', size: 8 },
            { left: '44%', top: '42%', size: 14 },
            { left: '61%', top: '26%', size: 9 },
            { left: '74%', top: '70%', size: 11 },
            { left: '88%', top: '38%', size: 7 },
          ].map((b, idx) => (
            <span
              key={idx}
              className="absolute rounded-full border border-white/50 bg-white/15"
              style={{ left: b.left, top: b.top, width: b.size, height: b.size }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
