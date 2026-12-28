import { z } from 'zod';
import type { FlavorId } from '../types/api.js';

export const FLAVOR_IDS: readonly [FlavorId, ...FlavorId[]] = [
  'yuzu-coast',
  'blood-orange',
  'glacier-mint',
  'midnight-fig',
];

export const flavorIdSchema = z.enum(FLAVOR_IDS);

export const singleItemSchema = z.object({
  kind: z.literal('single'),
  flavorId: flavorIdSchema,
  quantity: z.number().int().min(1).max(48),
});

export const sixPackItemSchema = z.object({
  kind: z.literal('six-pack'),
  quantity: z.number().int().min(1).max(12),
  slots: z.array(flavorIdSchema).length(6),
});

export const createOrderSchema = z.object({
  customer: z
    .object({
      name: z.string().trim().min(1, 'Name is required').max(120),
      email: z.string().trim().email('Valid email is required').max(180),
      note: z.string().trim().max(300).optional(),
    })
    .optional(),
  items: z
    .array(z.discriminatedUnion('kind', [singleItemSchema, sixPackItemSchema]))
    .min(1, 'Order must contain at least one item')
    .max(20, 'Too many distinct line items in a single order'),
});

export function sanitizeNote(note?: string): string | undefined {
  if (!note) return undefined;
  const cleaned = note.trim();
  return cleaned.length > 0 ? cleaned : undefined;
}
