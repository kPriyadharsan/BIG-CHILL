import type { VercelRequest, VercelResponse } from '@vercel/node';
import { getConfig } from '../src/utils/config.js';
import { applyCors, getRequestId, sendError, sendSuccess } from '../src/utils/http.js';
import { getEphemeralOrderCount } from '../src/services/orderService.js';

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

  const config = getConfig();
  sendSuccess(
    res,
    200,
    {
      service: 'big-chill-api',
      status: 'healthy',
      architecture: 'vercel-serverless',
      environment: config.nodeEnv,
      currency: config.currency,
      dataMode: 'mock-in-memory',
      paymentsConfigured: false,
      databaseConfigured: false,
      ephemeralOrdersSeen: getEphemeralOrderCount(),
      timestamp: new Date().toISOString(),
    },
    requestId
  );
}
