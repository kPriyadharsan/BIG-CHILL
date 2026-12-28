import assert from 'node:assert/strict';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import healthHandler from '../api/health.js';
import productsHandler from '../api/products.js';
import ordersHandler from '../api/orders.js';

interface MockResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: unknown;
  res: VercelResponse;
}

function makeMockRes(): MockResponse {
  const state: MockResponse = {
    statusCode: 200,
    headers: {},
    body: null,
    res: null as unknown as VercelResponse,
  };

  state.res = {
    setHeader(name: string, value: string | string[]) {
      state.headers[name.toLowerCase()] = Array.isArray(value) ? value.join(', ') : value;
      return state.res;
    },
    status(code: number) {
      state.statusCode = code;
      return state.res;
    },
    json(payload: unknown) {
      state.body = payload;
      return state.res;
    },
    end() {
      return state.res;
    },
  } as unknown as VercelResponse;

  return state;
}

function makeMockReq(
  method: string,
  options?: { query?: Record<string, string>; body?: unknown; origin?: string; host?: string }
): VercelRequest {
  return {
    method,
    query: options?.query ?? {},
    body: options?.body,
    headers: {
      ...(options?.origin ? { origin: options.origin } : {}),
      ...(options?.host ? { host: options.host } : {}),
    },
    cookies: {},
  } as unknown as VercelRequest;
}

function runTests(): void {
  // 1. Health check GET
  const healthRes = makeMockRes();
  healthHandler(makeMockReq('GET', { origin: 'http://localhost:5173' }), healthRes.res);
  assert.equal(healthRes.statusCode, 200);
  assert.equal(
    healthRes.headers['access-control-allow-origin'],
    'http://localhost:5173',
    'Expected allowed CORS origin header'
  );
  assert.equal((healthRes.body as { ok: boolean }).ok, true);
  assert.equal((healthRes.body as { data: { status: string } }).data.status, 'healthy');

  // 2. Health check wrong method
  const healthPostRes = makeMockRes();
  healthHandler(makeMockReq('POST'), healthPostRes.res);
  assert.equal(healthPostRes.statusCode, 405);

  // 3. Products GET all
  const productsRes = makeMockRes();
  productsHandler(makeMockReq('GET'), productsRes.res);
  assert.equal(productsRes.statusCode, 200);
  const catalogData = (productsRes.body as { data: { products: unknown[]; sixPackPolicy: { size: number } } }).data;
  assert.equal(catalogData.products.length, 4);
  assert.equal(catalogData.sixPackPolicy.size, 6);

  // 4. Products GET filter valid & invalid
  const filteredRes = makeMockRes();
  productsHandler(makeMockReq('GET', { query: { flavor: 'velvet-ube' } }), filteredRes.res);
  assert.equal(filteredRes.statusCode, 200);
  assert.equal((filteredRes.body as { data: { products: unknown[] } }).data.products.length, 1);

  const missingFlavorRes = makeMockRes();
  productsHandler(makeMockReq('GET', { query: { flavor: 'not-a-flavor' } }), missingFlavorRes.res);
  assert.equal(missingFlavorRes.statusCode, 404);

  // 5. Orders POST valid single + six-pack pricing recalculation
  const validOrderRes = makeMockRes();
  ordersHandler(
    makeMockReq('POST', {
      body: {
        customer: { name: 'Alex Rivera', email: 'alex@example.com', note: 'Extra cold' },
        items: [
          { kind: 'single', flavorId: 'espresso-wave', quantity: 2 },
          {
            kind: 'six-pack',
            quantity: 1,
            slots: [
              'espresso-wave',
              'ruby-berry',
              'zen-matcha',
              'velvet-ube',
              'velvet-ube',
              'ruby-berry',
            ],
          },
        ],
      },
    }),
    validOrderRes.res
  );
  assert.equal(validOrderRes.statusCode, 201);
  const order = (
    validOrderRes.body as {
      data: { totalCents: number; discountCents: number; totalCans: number; paymentMode: string };
    }
  ).data;
  // 2 * 400 = 800; six-pack raw = 400+400+400+425+425+400 = 2450, bundle = 2100, discount = 350
  assert.equal(order.totalCents, 2900);
  assert.equal(order.discountCents, 350);
  assert.equal(order.totalCans, 8);
  assert.equal(order.paymentMode, 'not-charged-demo');

  // 6. Orders POST invalid six-pack size (7 cans)
  const badPackRes = makeMockRes();
  ordersHandler(
    makeMockReq('POST', {
      body: {
        items: [
          {
            kind: 'six-pack',
            quantity: 1,
            slots: [
              'espresso-wave',
              'espresso-wave',
              'espresso-wave',
              'espresso-wave',
              'espresso-wave',
              'espresso-wave',
              'espresso-wave',
            ],
          },
        ],
      },
    }),
    badPackRes.res
  );
  assert.equal(badPackRes.statusCode, 422);

  // 7. Orders POST invalid JSON string
  const badJsonRes = makeMockRes();
  ordersHandler(makeMockReq('POST', { body: '{invalid-json' }), badJsonRes.res);
  assert.equal(badJsonRes.statusCode, 400);

  // 8. Orders OPTIONS preflight
  const preflightRes = makeMockRes();
  ordersHandler(makeMockReq('OPTIONS', { origin: 'http://127.0.0.1:5173' }), preflightRes.res);
  assert.equal(preflightRes.statusCode, 204);

  // 9. CORS wildcard Vercel preview origin allowed & spoofed origin rejected
  const prevAllowed = process.env.ALLOWED_ORIGINS;
  process.env.ALLOWED_ORIGINS = 'https://*.vercel.app';
  const previewCorsRes = makeMockRes();
  healthHandler(
    makeMockReq('GET', { origin: 'https://big-chill-git-main.vercel.app' }),
    previewCorsRes.res
  );
  assert.equal(
    previewCorsRes.headers['access-control-allow-origin'],
    'https://big-chill-git-main.vercel.app'
  );
  const spoofCorsRes = makeMockRes();
  healthHandler(
    makeMockReq('GET', { origin: 'https://evil.com/big-chill.vercel.app' }),
    spoofCorsRes.res
  );
  assert.equal(spoofCorsRes.headers['access-control-allow-origin'], undefined);
  const sameOriginRes = makeMockRes();
  healthHandler(
    makeMockReq('GET', { origin: 'https://custom-domain.example', host: 'custom-domain.example' }),
    sameOriginRes.res
  );
  assert.equal(
    sameOriginRes.headers['access-control-allow-origin'],
    'https://custom-domain.example'
  );
  if (prevAllowed === undefined) {
    delete process.env.ALLOWED_ORIGINS;
  } else {
    process.env.ALLOWED_ORIGINS = prevAllowed;
  }

  console.log('All 9 backend API & CORS assertions passed.');
}

runTests();
