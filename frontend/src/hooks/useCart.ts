import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  BeverageProduct,
  CartEntry,
  CartSingleEntry,
  CartSixPackEntry,
  FlavorId,
  SixPackBundlePolicy,
} from '../types/beverage';

const STORAGE_KEY = 'big-chill-bag-v1';

function loadInitialCart(): CartEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((entry): entry is CartEntry => {
      if (!entry || typeof entry !== 'object') return false;
      if (entry.kind === 'single') {
        return (
          typeof entry.key === 'string' &&
          typeof entry.flavorId === 'string' &&
          typeof entry.quantity === 'number' &&
          entry.quantity > 0
        );
      }
      if (entry.kind === 'six-pack') {
        return (
          typeof entry.key === 'string' &&
          Array.isArray(entry.slots) &&
          entry.slots.length === 6 &&
          typeof entry.quantity === 'number' &&
          entry.quantity > 0
        );
      }
      return false;
    });
  } catch {
    return [];
  }
}

export function useCart(products: BeverageProduct[], sixPackPolicy: SixPackBundlePolicy) {
  const [entries, setEntries] = useState<CartEntry[]>(() =>
    typeof window === 'undefined' ? [] : loadInitialCart()
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [entries]);

  const productMap = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products]
  );

  const addSingle = useCallback((flavorId: FlavorId, delta = 1) => {
    setEntries((prev) => {
      const key = `single:${flavorId}`;
      const existing = prev.find((e) => e.key === key) as CartSingleEntry | undefined;
      if (!existing) {
        if (delta <= 0) return prev;
        return [...prev, { key, kind: 'single', flavorId, quantity: delta }];
      }
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((e) => e.key !== key);
      }
      return prev.map((e) => (e.key === key ? { ...e, quantity: nextQty } : e));
    });
  }, []);

  const setSingleQty = useCallback((flavorId: FlavorId, qty: number) => {
    setEntries((prev) => {
      const key = `single:${flavorId}`;
      if (qty <= 0) {
        return prev.filter((e) => e.key !== key);
      }
      const existing = prev.find((e) => e.key === key);
      if (!existing) {
        return [...prev, { key, kind: 'single', flavorId, quantity: qty }];
      }
      return prev.map((e) => (e.key === key ? { ...e, quantity: qty } : e));
    });
  }, []);

  const addSixPack = useCallback((slots: FlavorId[]) => {
    if (slots.length !== 6) return;
    const sortedSignature = [...slots].sort().join(',');
    const key = `six-pack:${sortedSignature}`;
    setEntries((prev) => {
      const existing = prev.find((e) => e.key === key) as CartSixPackEntry | undefined;
      if (existing) {
        return prev.map((e) => (e.key === key ? { ...e, quantity: e.quantity + 1 } : e));
      }
      return [
        ...prev,
        {
          key,
          kind: 'six-pack',
          slots: [...slots],
          quantity: 1,
          createdAt: Date.now(),
        },
      ];
    });
  }, []);

  const updateEntryQuantity = useCallback((key: string, delta: number) => {
    setEntries((prev) =>
      prev
        .map((entry) =>
          entry.key === key ? { ...entry, quantity: entry.quantity + delta } : entry
        )
        .filter((entry) => entry.quantity > 0)
    );
  }, []);

  const removeEntry = useCallback((key: string) => {
    setEntries((prev) => prev.filter((entry) => entry.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setEntries([]);
  }, []);

  const getSingleCount = useCallback(
    (flavorId: FlavorId) => {
      const entry = entries.find((e) => e.kind === 'single' && e.flavorId === flavorId);
      return entry ? entry.quantity : 0;
    },
    [entries]
  );

  const summary = useMemo(() => {
    let totalCans = 0;
    let singleCansCount = 0;
    let sixPacksCount = 0;
    let subtotalCents = 0;
    let savingsCents = 0;
    const singleTraySlots: FlavorId[] = [];

    for (const entry of entries) {
      if (entry.kind === 'single') {
        const product = productMap.get(entry.flavorId);
        const unit = product?.priceCents ?? 400;
        subtotalCents += unit * entry.quantity;
        singleCansCount += entry.quantity;
        totalCans += entry.quantity;
        for (let i = 0; i < entry.quantity && singleTraySlots.length < 6; i++) {
          singleTraySlots.push(entry.flavorId);
        }
      } else {
        const packRaw = entry.slots.reduce(
          (acc, flavorId) => acc + (productMap.get(flavorId)?.priceCents ?? 400),
          0
        );
        const packTotal = sixPackPolicy.bundlePriceCents * entry.quantity;
        subtotalCents += packTotal;
        savingsCents += Math.max(0, packRaw - sixPackPolicy.bundlePriceCents) * entry.quantity;
        sixPacksCount += entry.quantity;
        totalCans += sixPackPolicy.size * entry.quantity;
      }
    }

    return {
      totalCans,
      singleCansCount,
      sixPacksCount,
      subtotalCents,
      savingsCents,
      singleTraySlots,
      isEmpty: entries.length === 0,
    };
  }, [entries, productMap, sixPackPolicy]);

  return {
    entries,
    summary,
    addSingle,
    setSingleQty,
    addSixPack,
    updateEntryQuantity,
    removeEntry,
    clearCart,
    getSingleCount,
  };
}
