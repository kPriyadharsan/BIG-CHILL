import { useState } from 'react';
import { Menu, ShoppingBag, Volume2, VolumeX, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import type { BeverageProduct } from '../types/beverage';
import { BrandLogo } from './BrandLogo';

export interface NavItem {
  id: string;
  label: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'flavors', label: 'Flavors', href: '#flavors' },
  { id: 'experience', label: 'Craft 3D', href: '#experience' },
  { id: 'lab', label: 'Can Lab', href: '#lab' },
  { id: 'six-pack', label: 'Six-Pack', href: '#six-pack' },
  { id: 'story', label: 'Story', href: '#story' },
];

interface NavbarProps {
  flavor: BeverageProduct;
  activeSection: string;
  bagCount: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onOpenBag: () => void;
  scrolled: boolean;
  submerged?: boolean;
}

export function Navbar({
  flavor,
  activeSection,
  bagCount,
  soundEnabled,
  onToggleSound,
  onOpenBag,
  scrolled,
  submerged = false,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { palette } = flavor;
  const fg = submerged && !scrolled ? '#FFFFFF' : palette.ink;
  const borderCol = submerged && !scrolled ? 'rgba(255,255,255,0.45)' : `${palette.ink}33`;
  const waveStroke = submerged && !scrolled ? 'rgba(255,255,255,0.88)' : palette.wordmark;

  return (
    <>
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
          scrolled ? 'py-2.5 backdrop-blur-md shadow-[0_1px_0_rgba(0,0,0,0.06)]' : 'py-5'
        }`}
        style={{
          backgroundColor: scrolled ? `${palette.backdrop}CC` : 'transparent',
          color: fg,
        }}
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-10 flex items-center justify-between gap-4">
          {/* Brand wordmark + logo */}
          <a
            href="#hero"
            className="font-display font-extrabold text-xl sm:text-2xl tracking-[-0.04em] leading-none flex items-center gap-2.5 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 rounded transition-colors duration-300"
            style={{ color: fg }}
            aria-label="BIG CHILL home"
          >
            <BrandLogo className="w-8 h-8 sm:w-9 sm:h-9 drop-shadow-sm" />
            BIG CHILL
          </a>

          {/* Center desktop navigation with wavy active underline */}
          <nav
            className="hidden md:flex items-center gap-7 lg:gap-9"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  className="relative py-1 text-sm font-semibold tracking-[-0.01em] transition-all duration-300 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
                  style={{ opacity: isActive ? 1 : 0.72, color: fg }}
                >
                  {item.label}
                  {isActive && (
                    <span
                      className="bc-nav-wave absolute left-0 right-0 -bottom-1 h-2 overflow-hidden block"
                      aria-hidden="true"
                    >
                      <svg width="96" height="8" viewBox="0 0 96 8" fill="none">
                        <path
                          d="M0 4 Q4 0 8 4 T16 4 T24 4 T32 4 T40 4 T48 4 T56 4 T64 4 T72 4 T80 4 T88 4 T96 4"
                          stroke={waveStroke}
                          strokeWidth="2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  )}
                </a>
              );
            })}
          </nav>

          {/* Right action buttons */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              aria-pressed={soundEnabled}
              className="w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                borderColor: borderCol,
                backgroundColor: soundEnabled ? fg : 'transparent',
                color: soundEnabled ? (submerged && !scrolled ? palette.ink : palette.backdrop) : fg,
              }}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenBag}
              aria-label={`Open shopping bag (${bagCount} items)`}
              className="relative w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                borderColor: borderCol,
                backgroundColor:
                  bagCount > 0
                    ? submerged && !scrolled
                      ? 'rgba(255,255,255,0.22)'
                      : `${palette.backdrop}E6`
                    : 'transparent',
                color: fg,
              }}
            >
              <ShoppingBag className="w-4 h-4" />
              {bagCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[20px] h-[20px] px-1 rounded-full text-[11px] font-bold flex items-center justify-center shadow-sm"
                  style={{
                    backgroundColor: submerged && !scrolled ? '#FFFFFF' : palette.ink,
                    color: submerged && !scrolled ? palette.ink : palette.backdrop,
                  }}
                >
                  {bagCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 active:scale-95 cursor-pointer"
              style={{ borderColor: borderCol, color: fg }}
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 md:hidden flex flex-col justify-between p-6"
            style={{ backgroundColor: palette.backdrop, color: palette.ink }}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-extrabold text-2xl tracking-[-0.04em] flex items-center gap-2.5">
                <BrandLogo className="w-9 h-9" />
                BIG CHILL
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="w-10 h-10 rounded-full border flex items-center justify-center"
                style={{ borderColor: `${palette.ink}33` }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex flex-col gap-5 my-auto" aria-label="Mobile links">
              {NAV_ITEMS.map((item, idx) => (
                <motion.a
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  initial={{ opacity: 0, x: -24 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 * idx, duration: 0.35 }}
                  className="font-display font-extrabold text-4xl tracking-[-0.03em] hover:opacity-75 transition-opacity"
                  style={{
                    color: activeSection === item.id ? palette.wordmark : palette.ink,
                  }}
                >
                  {item.label}
                </motion.a>
              ))}
            </nav>

            <div className="flex flex-col gap-3">
              <a
                href="#six-pack"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3.5 rounded-full text-center font-bold text-sm tracking-wide"
                style={{ backgroundColor: palette.pillBg, color: palette.pillText }}
              >
                Build your six-pack
              </a>
              <p className="font-mono-tech text-[11px] uppercase tracking-widest opacity-60 text-center">
                Cold-pressed botanical sparkling · 330 ml
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
