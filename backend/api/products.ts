import type { VercelRequest, VercelResponse } from '@vercel/node';
import { listProducts } from '../src/services/productService.js';
import { applyCors, getRequestId, sendError, sendSuccess } from '../src/utils/http.js';

export default function handler(req: VercelRequest, res: VercelResponse): void {
  const requestId = getRequestId(req);
  if (applyCors(req, res, ['GET'])) {
    return;
  }

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET, OPTIONS');
    sendError(res, 405, 'METHOD_NOT_ALLOWED', 'Only GET requests are supported.', requestId);
    return;
  }

  try {
    const rawFlavor = req.query.flavor;
    const flavorFilter = Array.isArray(rawFlavor) ? rawFlavor[0] : rawFlavor;

    const catalog = listProducts(flavorFilter);
    if (flavorFilter && catalog.products.length === 0) {
      sendError(
        res,
        404,
        'PRODUCT_NOT_FOUND',
        `No BIG CHILL flavor found matching "${flavorFilter}".`,
        requestId
      );
      return;
    }

    sendSuccess(res, 200, catalog, requestId);
  } catch (error) {
    console.error('[api/products]', error);
    sendError(
      res,
      500,
      'INTERNAL_ERROR',
      'Unable to load the BIG CHILL product catalog.',
      requestId
    );
  }
}
