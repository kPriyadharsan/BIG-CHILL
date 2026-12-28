import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createMockOrder, OrderPricingError } from '../src/services/orderService.js';
import {
  applyCors,
  getRequestId,
  parseJsonBody,
  sendError,
  sendSuccess,
} from '../src/utils/http.js';
import { createOrderSchema } from '../src/utils/validation.js';

export default function handler(req: VercelRequest, res: VercelResponse): void {
  const requestId = getRequestId(req);
  if (applyCors(req, res, ['POST'])) {
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Only POST requests are supported.', requestId);
    return;
  }

  const parsedBody = parseJsonBody(req);
  if (parsedBody === undefined) {
    sendError(res, 400, 'INVALID_JSON', 'Request body must be valid JSON.', requestId);
    return;
  }
  if (parsedBody === null || typeof parsedBody !== 'object') {
    sendError(res, 400, 'MISSING_BODY', 'Request body is required.', requestId);
    return;
  }

  const validation = createOrderSchema.safeParse(parsedBody);
  if (!validation.success) {
    sendError(
      res,
      422,
      'VALIDATION_ERROR',
      'Order payload failed validation.',
      requestId,
      validation.error.flatten()
    );
    return;
  }

  try {
    const order = createMockOrder(validation.data);
    sendSuccess(res, 201, order, requestId);
  } catch (error) {
    if (error instanceof OrderPricingError) {
      sendError(res, 409, error.code, error.message, requestId);
      return;
    }
    console.error('[api/orders]', error);
    sendError(res, 500, 'INTERNAL_ERROR', 'Unable to process demo order.', requestId);
  }
}
