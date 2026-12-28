/**
 * Lightweight local dev adapter using Node's built-in http module.
 * Executes the exact Vercel serverless handlers in `api/*.ts` with zero Express dependency.
 * For production, deploy directly to Vercel (or run `vercel dev`).
 */
import http from 'node:http';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import healthHandler from '../api/health.js';
import productsHandler from '../api/products.js';
import ordersHandler from '../api/orders.js';

const PORT = Number(process.env.PORT ?? 3001);

const ROUTES: Record<string, (req: VercelRequest, res: VercelResponse) => void> = {
  '/api/health': healthHandler,
  '/api/products': productsHandler,
  '/api/orders': ordersHandler,
};

function createVercelResponse(res: http.ServerResponse): VercelResponse {
  const vRes = res as unknown as VercelResponse;
  vRes.status = (code: number) => {
    res.statusCode = code;
    return vRes;
  };
  vRes.json = (body: unknown) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(body));
    return vRes;
  };
  vRes.send = (body: unknown) => {
    if (typeof body === 'object' && body !== null) {
      return vRes.json(body);
    }
    res.end(String(body ?? ''));
    return vRes;
  };
  return vRes;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host ?? `localhost:${PORT}`}`);
  const routeHandler = ROUTES[url.pathname];

  if (!routeHandler) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(
      JSON.stringify({
        ok: false,
        error: { code: 'NOT_FOUND', message: `Unknown API route: ${url.pathname}` },
        requestId: 'local_dev',
      })
    );
    return;
  }

  const query: Record<string, string | string[]> = {};
  for (const [key, value] of url.searchParams.entries()) {
    const existing = query[key];
    if (existing === undefined) {
      query[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      query[key] = [existing, value];
    }
  }

  const chunks: Buffer[] = [];
  req.on('data', (chunk: Buffer) => chunks.push(chunk));
  req.on('end', () => {
    const rawBody = Buffer.concat(chunks).toString('utf8');
    const vReq = req as unknown as VercelRequest;
    vReq.query = query;
    vReq.cookies = {};
    vReq.body = rawBody.length > 0 ? rawBody : undefined;

    const vRes = createVercelResponse(res);
    routeHandler(vReq, vRes);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`BIG CHILL local serverless adapter listening at http://127.0.0.1:${PORT}`);
  console.log('Routes: GET /api/health | GET /api/products | POST /api/orders');
});
