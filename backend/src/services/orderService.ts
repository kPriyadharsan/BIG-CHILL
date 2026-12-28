import crypto from 'node:crypto';
import { SIX_PACK_POLICY } from '../data/catalog.js';
import { getProductMap } from './productService.js';
import type {
  CreateOrderRequest,
  OrderRecord,
  PricedOrderLine,
} from '../types/api.js';
import { getConfig } from '../utils/config.js';
import { sanitizeNote } from '../utils/validation.js';

// In-memory store strictly for ephemeral mock/demo inspection inside a warm instance.
// Not durable across serverless cold starts — replace with a database repository in production.
const ephemeralOrders: OrderRecord[] = [];
const MAX_EPHEMERAL_ORDERS = 100;

export class OrderPricingError extends Error {
  public readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'OrderPricingError';
    this.code = code;
  }
}

export function createMockOrder(payload: CreateOrderRequest): OrderRecord {
  const productMap = getProductMap();
  const { currency } = getConfig();

  const pricedLines: PricedOrderLine[] = [];
  let subtotalBeforeDiscountCents = 0;
  let totalCents = 0;
  let totalCans = 0;

  for (const item of payload.items) {
    if (item.kind === 'single') {
      const product = productMap.get(item.flavorId);
      if (!product || !product.inStock) {
        throw new OrderPricingError(
          'PRODUCT_UNAVAILABLE',
          `Flavor "${item.flavorId}" is currently unavailable.`
        );
      }

      const lineTotal = product.priceCents * item.quantity;
      subtotalBeforeDiscountCents += lineTotal;
      totalCents += lineTotal;
      totalCans += item.quantity;

      pricedLines.push({
        kind: 'single',
        label: product.name,
        quantity: item.quantity,
        unitPriceCents: product.priceCents,
        lineTotalCents: lineTotal,
        breakdown: { [product.id]: item.quantity },
      });
    } else {
      const breakdown: Record<string, number> = {};
      let individualPackValueCents = 0;

      for (const flavorId of item.slots) {
        const product = productMap.get(flavorId);
        if (!product || !product.inStock) {
          throw new OrderPricingError(
            'PRODUCT_UNAVAILABLE',
            `Flavor "${flavorId}" inside your six-pack is unavailable.`
          );
        }
        breakdown[flavorId] = (breakdown[flavorId] ?? 0) + 1;
        individualPackValueCents += product.priceCents;
      }

      const lineRawValue = individualPackValueCents * item.quantity;
      const lineTotal = SIX_PACK_POLICY.bundlePriceCents * item.quantity;

      subtotalBeforeDiscountCents += lineRawValue;
      totalCents += lineTotal;
      totalCans += SIX_PACK_POLICY.size * item.quantity;

      pricedLines.push({
        kind: 'six-pack',
        label: SIX_PACK_POLICY.label,
        quantity: item.quantity,
        unitPriceCents: SIX_PACK_POLICY.bundlePriceCents,
        lineTotalCents: lineTotal,
        breakdown,
      });
    }
  }

  // Also apply automatic multi-single six-pack savings display only when user builds packs explicitly.
  const discountCents = Math.max(0, subtotalBeforeDiscountCents - totalCents);
  const orderId = `BC-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`;

  const record: OrderRecord = {
    orderId,
    status: 'accepted_mock',
    persistenceMode: 'in-memory-mock',
    paymentMode: 'not-charged-demo',
    currency,
    totalCents,
    discountCents,
    subtotalBeforeDiscountCents,
    totalCans,
    lines: pricedLines,
    customer: payload.customer
      ? {
          name: payload.customer.name.trim(),
          email: payload.customer.email.trim(),
          ...(sanitizeNote(payload.customer.note)
            ? { note: sanitizeNote(payload.customer.note) }
            : {}),
        }
      : null,
    notice:
      'Demo order validated by the BIG CHILL serverless API. No payment was processed and no persistent database write occurred.',
    createdAt: new Date().toISOString(),
  };

  ephemeralOrders.unshift(record);
  if (ephemeralOrders.length > MAX_EPHEMERAL_ORDERS) {
    ephemeralOrders.length = MAX_EPHEMERAL_ORDERS;
  }

  return record;
}

export function getEphemeralOrderCount(): number {
  return ephemeralOrders.length;
}
