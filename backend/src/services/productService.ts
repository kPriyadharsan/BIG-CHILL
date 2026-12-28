import { BEVERAGE_CATALOG, SIX_PACK_POLICY } from '../data/catalog.js';
import type { BeverageProduct, FlavorId, ProductCatalogResponse } from '../types/api.js';
import { getConfig } from '../utils/config.js';

export function listProducts(filterFlavor?: string): ProductCatalogResponse {
  const { currency } = getConfig();
  const normalized = filterFlavor?.trim().toLowerCase();

  const products = normalized
    ? BEVERAGE_CATALOG.filter((item) => item.id === normalized)
    : BEVERAGE_CATALOG;

  return {
    currency,
    products,
    sixPackPolicy: SIX_PACK_POLICY,
    mode: 'mock-catalog',
    updatedAt: '2026-12-28T00:00:00.000Z',
  };
}

export function getProductById(id: FlavorId): BeverageProduct | undefined {
  return BEVERAGE_CATALOG.find((item) => item.id === id);
}

export function getProductMap(): Map<FlavorId, BeverageProduct> {
  return new Map(BEVERAGE_CATALOG.map((item) => [item.id, item]));
}
