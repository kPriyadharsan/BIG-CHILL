import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FALLBACK_CATALOG } from './services/fallbackCatalog';
import { fetchCatalog } from './services/api';
import type { FlavorId, ProductCatalogResponse } from './types/beverage';
import { useCart } from './hooks/useCart';
import { useSound } from './hooks/useSound';
import { useReducedMotion } from './hooks/useReducedMotion';
import { useWebGLSupport } from './hooks/useWebGLSupport';
import { initSectionReveals } from './animations/scrollChoreography';
import { Navbar } from './components/Navbar';
import { BagDrawer } from './components/BagDrawer';
import { LoadingCurtain } from './components/LoadingCurtain';
import { HeroSection } from './sections/HeroSection';
import { LiquidExperienceSection } from './sections/LiquidExperienceSection';
import { FlavorCollectionSection } from './sections/FlavorCollectionSection';
import { ProductLabSection } from './sections/ProductLabSection';
import { SixPackBuilderSection } from './sections/SixPackBuilderSection';
import { BrandStorySection } from './sections/BrandStorySection';
import { ClosingCtaFooter } from './sections/ClosingCtaFooter';

export default function App() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [catalog, setCatalog] = useState<ProductCatalogResponse>(FALLBACK_CATALOG);
  const [apiSource, setApiSource] = useState<'live-api' | 'fallback'>('fallback');
  const [activeFlavorId, setActiveFlavorId] = useState<FlavorId>('espresso-wave');
  const [pendingFlavorId, setPendingFlavorId] = useState<FlavorId | null>(null);
  const [headerSubmerged, setHeaderSubmerged] = useState(false);
  const [switchVersion, setSwitchVersion] = useState(0);
  const [bagOpen, setBagOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const reducedMotion = useReducedMotion();
  const webglSupported = useWebGLSupport();
  const sound = useSound();

  const cart = useCart(catalog.products, catalog.sixPackPolicy);

  // Hydrate catalog from serverless backend API (falls back seamlessly if API offline)
  useEffect(() => {
    let active = true;
    void fetchCatalog().then((res) => {
      if (!active) return;
      setCatalog(res.catalog);
      setApiSource(res.source);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeFlavor = useMemo(
    () => catalog.products.find((p) => p.id === activeFlavorId) ?? catalog.products[0],
    [catalog.products, activeFlavorId]
  );

  const pendingFlavor = useMemo(
    () => (pendingFlavorId ? catalog.products.find((p) => p.id === pendingFlavorId) ?? null : null),
    [catalog.products, pendingFlavorId]
  );

  // Synchronize CSS custom properties smoothly on flavor change
  useEffect(() => {
    const root = document.documentElement;
    const { palette } = activeFlavor;
    root.style.setProperty('--bc-backdrop', palette.backdrop);
    root.style.setProperty('--bc-liquid-top', palette.liquidTop);
    root.style.setProperty('--bc-liquid-deep', palette.liquidDeep);
    root.style.setProperty('--bc-liquid-crest', palette.liquidCrest);
    root.style.setProperty('--bc-wordmark', palette.wordmark);
    root.style.setProperty('--bc-ink', palette.ink);
    root.style.setProperty('--bc-muted-ink', palette.mutedInk);
    root.style.setProperty('--bc-can-primary', palette.canPrimary);
    root.style.setProperty('--bc-can-secondary', palette.canSecondary);
    root.style.setProperty('--bc-can-accent', palette.canAccent);
    root.style.setProperty('--bc-pill-bg', palette.pillBg);
    root.style.setProperty('--bc-pill-text', palette.pillText);
  }, [activeFlavor]);

  // GSAP scroll reveals
  useEffect(() => {
    if (!rootRef.current) return;
    return initSectionReveals(rootRef.current, reducedMotion);
  }, [reducedMotion]);

  // Track scrolled navbar state & active section highlight
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const sectionIds = ['hero', 'experience', 'flavors', 'lab', 'six-pack', 'story'];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { threshold: [0.2, 0.5], rootMargin: '-12% 0px -30% 0px' }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2100);
  }, []);

  const handleCommitFlavor = useCallback(() => {
    setPendingFlavorId((pending) => {
      if (pending) {
        setActiveFlavorId(pending);
      }
      return pending;
    });
  }, []);

  const handleSelectFlavor = useCallback(
    (id: FlavorId, scrollToHero = false) => {
      if (id === activeFlavorId && !pendingFlavorId) {
        if (scrollToHero) {
          document.getElementById('hero')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
        return;
      }

      if (reducedMotion) {
        setActiveFlavorId(id);
        setPendingFlavorId(null);
      } else {
        // Trigger real 3D rising-liquid flood transition inside HeroCanvas!
        setPendingFlavorId(id);
        setSwitchVersion((v) => v + 1);
      }

      if (scrollToHero) {
        document.getElementById('hero')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [activeFlavorId, pendingFlavorId, reducedMotion]
  );

  const handleAddSingle = useCallback(
    (flavorId: FlavorId) => {
      cart.addSingle(flavorId, 1);
      sound.playPop(1.05);
      const item = catalog.products.find((p) => p.id === flavorId);
      if (item) {
        showToast(`Added ${item.name} to bag`);
      }
    },
    [cart, catalog.products, showToast, sound]
  );

  const handleAddSixPack = useCallback(
    (slots: FlavorId[]) => {
      cart.addSixPack(slots);
      sound.playPop(1.25);
      showToast('Custom Six-Pack added to bag!');
    },
    [cart, showToast, sound]
  );

  const handlePackSinglesToSixPack = useCallback(() => {
    const slots = cart.summary.singleTraySlots;
    if (slots.length !== 6) return;
    slots.forEach((fid) => cart.addSingle(fid, -1));
    cart.addSixPack(slots);
    sound.playPop(1.3);
    showToast('Bundled 6 single cans into a Six-Pack!');
  }, [cart, showToast, sound]);

  return (
    <div ref={rootRef} className="min-h-screen w-full relative">
      <LoadingCurtain reducedMotion={reducedMotion} />

      <Navbar
        flavor={activeFlavor}
        activeSection={activeSection}
        bagCount={cart.summary.totalCans}
        soundEnabled={sound.enabled}
        onToggleSound={sound.toggle}
        onOpenBag={() => setBagOpen(true)}
        scrolled={scrolled}
        submerged={headerSubmerged}
      />

      <main>
        <HeroSection
          products={catalog.products}
          activeFlavor={activeFlavor}
          pendingFlavor={pendingFlavor}
          switchVersion={switchVersion}
          singleCountInBag={cart.getSingleCount(activeFlavor.id)}
          headerSubmerged={headerSubmerged}
          webglSupported={webglSupported}
          reducedMotion={reducedMotion}
          onSelectFlavor={(id) => handleSelectFlavor(id, false)}
          onCommitFlavor={handleCommitFlavor}
          onSubmergedChange={setHeaderSubmerged}
          onAddToBag={handleAddSingle}
          onOpenBag={() => setBagOpen(true)}
          onSplashImpact={sound.playSplash}
          onTabPop={sound.playCanOpen}
        />

        <FlavorCollectionSection
          products={catalog.products}
          activeFlavorId={activeFlavor.id}
          getSingleCount={cart.getSingleCount}
          onSelectFlavor={handleSelectFlavor}
          onAddToBag={handleAddSingle}
        />

        <LiquidExperienceSection
          flavor={activeFlavor}
          webglSupported={webglSupported}
          reducedMotion={reducedMotion}
        />

        <ProductLabSection
          products={catalog.products}
          activeFlavor={activeFlavor}
          webglSupported={webglSupported}
          reducedMotion={reducedMotion}
          onSelectFlavor={(id) => handleSelectFlavor(id, false)}
          onCanOpenSound={sound.playCanOpen}
          onShakeSound={() => sound.playPop(0.8)}
        />

        <SixPackBuilderSection
          products={catalog.products}
          activeFlavor={activeFlavor}
          sixPackPolicy={catalog.sixPackPolicy}
          onAddSixPack={handleAddSixPack}
          onSlotSound={sound.playPop}
        />

        <BrandStorySection activeFlavor={activeFlavor} />
      </main>

      <ClosingCtaFooter
        activeFlavor={activeFlavor}
        onOpenBag={() => setBagOpen(true)}
      />

      <BagDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        activeFlavor={activeFlavor}
        products={catalog.products}
        sixPackPolicy={catalog.sixPackPolicy}
        entries={cart.entries}
        summary={cart.summary}
        onSetSingleQty={cart.setSingleQty}
        onUpdateEntryQty={cart.updateEntryQuantity}
        onRemoveEntry={cart.removeEntry}
        onClearCart={cart.clearCart}
        onPackSinglesToSixPack={handlePackSinglesToSixPack}
        apiSource={apiSource}
      />

      {/* Crisp minimal feedback toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-full text-xs font-bold shadow-xl pointer-events-none"
            style={{
              backgroundColor: activeFlavor.palette.pillBg,
              color: activeFlavor.palette.pillText,
            }}
            role="status"
            aria-live="polite"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
