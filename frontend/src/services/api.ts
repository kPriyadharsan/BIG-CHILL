import { FALLBACK_CATALOG } from './fallbackCatalog';
import type {
  ApiErrorEnvelope,
  ApiSuccessEnvelope,
  FlavorId,
  OrderRecord,
  ProductCatalogResponse,
} from '../types/beverage';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ?? '';

export function formatMoney(cents: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

export async function fetchCatalog(): Promise<{
  catalog: ProductCatalogResponse;
  source: 'live-api' | 'fallback';
}> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${API_BASE}/api/products`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    window.clearTimeout(timer);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const payload = (await res.json()) as ApiSuccessEnvelope<ProductCatalogResponse>;
    if (!payload.ok || !Array.isArray(payload.data?.products)) {
      throw new Error('Unexpected catalog payload');
    }
    return { catalog: payload.data, source: 'live-api' };
  } catch {
    return { catalog: FALLBACK_CATALOG, source: 'fallback' };
  }
}

export interface SubmitOrderPayload {
  customer?: {
    name: string;
    email: string;
    note?: string;
  };
  items: Array<
    | { kind: 'single'; flavorId: FlavorId; quantity: number }
    | { kind: 'six-pack'; quantity: number; slots: FlavorId[] }
  >;
}

export async function submitOrder(payload: SubmitOrderPayload): Promise<{
  order: OrderRecord;
  mode: 'live-api' | 'client-demo-fallback';
}> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(`${API_BASE}/api/orders`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    window.clearTimeout(timer);

    const data = (await res.json()) as ApiSuccessEnvelope<OrderRecord> | ApiErrorEnvelope;
    if (!res.ok || !data.ok) {
      const message = !data.ok ? data.error.message : `Order failed (HTTP ${res.status})`;
      throw new Error(message);
    }

    return { order: data.data, mode: 'live-api' };
  } catch (err) {
    window.clearTimeout(timer);
    if (err instanceof Error && !err.message.includes('fetch') && err.name !== 'AbortError') {
      throw err;
    }
    throw new Error(
      'The BIG CHILL API server is not reachable right now. Start the backend server (`npm run dev` in backend/) to validate and place mock orders.'
    );
  }
}
