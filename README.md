# BIG CHILL

Premium cold-pressed botanical sparkling beverages — original 3D e-commerce experience built as two independently installable and deployable applications (`frontend/` and `backend/`).

## Project Structure

```text
BIG CHILL/
├── frontend/                  # React 19 + Vite + TypeScript + Tailwind v4 + R3F/Three.js
│   ├── public/
│   ├── src/
│   │   ├── animations/        # GSAP ScrollTrigger reveal helpers
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── 3d/            # Procedural 330ml can, GLSL wave cutaway, dive & lab scenes
│   │   │   ├── BagDrawer.tsx
│   │   │   ├── CanThumbnail.tsx
│   │   │   ├── FlavorBadge.tsx
│   │   │   ├── FlavorFloodTransition.tsx
│   │   │   ├── LoadingCurtain.tsx
│   │   │   └── Navbar.tsx
│   │   ├── hooks/             # Persistent cart, Web Audio synth, reduced motion, WebGL check
│   │   ├── sections/          # Hero, Flavor Collection, Liquid Dive, Can Lab, Six-Pack, Story, Footer
│   │   ├── services/          # Typed serverless API client + offline preview catalog fallback
│   │   ├── styles/            # Tailwind v4 + dynamic flavor CSS tokens
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── backend/                   # Node.js + TypeScript Vercel-compatible serverless API
│   ├── api/
│   │   ├── health.ts          # GET /api/health
│   │   ├── products.ts        # GET /api/products (?flavor=<id>)
│   │   └── orders.ts          # POST /api/orders
│   ├── scripts/
│   │   ├── local-dev.ts       # Zero-Express local node:http adapter for the exact api/*.ts handlers
│   │   └── test-api.ts        # Unit/handler test suite
│   ├── src/
│   │   ├── data/              # Structured mock beverage catalog & six-pack bundle policy
│   │   ├── services/          # Product & server-side order pricing services
│   │   ├── types/
│   │   └── utils/             # Config, CORS/response envelopes, Zod validation
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── vercel.json
│
├── .gitignore
└── README.md
```

## Flavors (Original Recipes)

| Flavor | Profile | Price |
| --- | --- | --- |
| **Espresso Wave** | Slow-steeped dark roast coffee, silky micro-foam & cold chill | `$4.00` |
| **Zen Matcha** | Shade-grown spring tea leaf, whisked ice cold & zero heaviness | `$4.00` |
| **Ruby Berry** | Crushed wild strawberries, velvety chill & zero caffeine | `$4.00` |
| **Velvet Ube** | Purple yam & toasted coconut mist, clouded over crystal ice | `$4.25` |

Custom 6-Pack bundle: mix any 6 cans for **`$21.00`** (server-validated).

## Local Development

### 1. Backend Serverless API

```bash
cd backend
npm install
npm run test:api     # Run handler assertions
npm run typecheck    # TypeScript validation
npm run build        # Emit compiled output to dist/
npm run dev          # Starts local adapter at http://127.0.0.1:3001
```

Or run directly with Vercel CLI:

```bash
cd backend
npm run dev:vercel
```

### 2. Frontend Storefront

```bash
cd frontend
npm install
npm run typecheck    # TypeScript validation
npm run build        # Production build to dist/
npm run dev          # Starts Vite dev server at http://localhost:5173 (proxies /api -> 3001)
```

## Vercel Deployment Configuration

All three `vercel.json` manifests are configured (`vercel.json`, `frontend/vercel.json`, and `backend/vercel.json`).

### Recommended: Two Separate Vercel Projects (Full Frontend + Serverless API)

1. **Backend API Project (`big-chill-api`)**
   - Import repo `kPriyadharsan/BIG-CHILL` → set **Root Directory** to `backend`.
   - Uses [backend/vercel.json](backend/vercel.json) (`framework: null`, `maxDuration: 10`, security + `no-store` headers).
   - Auto-exposes: `GET /api/health`, `GET /api/products`, `POST /api/orders`.
   - Environment variables:
     - `ALLOWED_ORIGINS` — e.g. `https://big-chill.vercel.app,https://*.vercel.app` (supports exact origins, same-origin, and safe single-label wildcards).
     - `ORDER_CURRENCY` — ISO 4217 code (default `USD`).
     - Future placeholders (not wired): `DATABASE_URL`, `PAYMENT_PROVIDER_SECRET_KEY`.

2. **Frontend Storefront Project (`big-chill-web`)**
   - Import repo `kPriyadharsan/BIG-CHILL` → set **Root Directory** to `frontend`.
   - Uses [frontend/vercel.json](frontend/vercel.json) (Vite build → `dist`, SPA rewrites excluding `/api/*` and static assets, immutable `/assets/*` caching, security headers).
   - Environment variables:
     - `VITE_API_BASE_URL` — deployed backend URL (e.g. `https://big-chill-api.vercel.app`). Leave empty in local Vite dev to use the `/api` proxy.

### Quick Root Deployment (Frontend-only fallback if Root Directory is left as `./`)
- Root [vercel.json](vercel.json) runs `npm --prefix frontend ci` and `npm --prefix frontend run build`, serving `frontend/dist`. Set `VITE_API_BASE_URL` to your deployed `backend` project to enable live `POST /api/orders` checkout.

## Mock Data & Payment Transparency

- Product catalog and order handling use an in-memory mock layer inside `backend/src/`.
- `POST /api/orders` performs real Zod validation and authoritative server-side total recalculation, then returns an `accepted_mock` receipt. No payment processor is connected and orders are not persisted across serverless cold starts.
