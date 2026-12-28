import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

interface LoadingCurtainProps {
  reducedMotion: boolean;
}

/**
 * Brief branded entrance wave curtain — completes quickly so the 3D hero
 * immediately commands the viewport without blocking content.
 */
export function LoadingCurtain({ reducedMotion }: LoadingCurtainProps) {
  const [visible, setVisible] = useState(!reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setVisible(false);
      return;
    }
    const timer = window.setTimeout(() => setVisible(false), 620);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 0 }}
          exit={{ y: '-105%' }}
          transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#2C1A04] text-[#FFF8E7] pointer-events-none"
          aria-hidden="true"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.38 }}
            className="flex flex-col items-center text-center space-y-3"
          >
            <BrandLogo className="w-24 h-24 sm:w-28 sm:h-28 drop-shadow-[0_10px_28px_rgba(14,165,233,0.45)]" />
            <p className="font-display font-extrabold text-5xl sm:text-6xl tracking-[-0.04em]">
              BIG CHILL
            </p>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.28em] text-[#FDE68A]/80">
              Pouring at 2°C
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
