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
| **Yuzu Coast** | Sun-ripened yuzu peel, sea salt & crisp white tea | `$4.00` |
| **Blood Orange** | Ruby Moro citrus, crushed ginger & sparkling spring water | `$4.00` |
| **Glacier Mint** | Wild garden mint, Persian lime & alpine mineral fizz | `$4.00` |
| **Midnight Fig** | Black mission fig, crushed hibiscus & smoked vanilla | `$4.25` |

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

Deploy `frontend/` and `backend/` as **two separate Vercel projects**:

### Backend project (`Root Directory: backend`)
- Functions in `api/health.ts`, `api/products.ts`, `api/orders.ts` are auto-detected using `backend/vercel.json`.
- Environment variables:
  - `ALLOWED_ORIGINS` — comma-separated frontend origins (e.g., `https://big-chill.vercel.app`)
  - `ORDER_CURRENCY` — ISO 4217 code (default `USD`)
- Future integration placeholders (not currently wired): `DATABASE_URL`, `PAYMENT_PROVIDER_SECRET_KEY`.

### Frontend project (`Root Directory: frontend`)
- Framework preset: **Vite** (`npm run build`, output directory `dist`).
- Environment variables:
  - `VITE_API_BASE_URL` — deployed backend origin (e.g., `https://big-chill-api.vercel.app`). Leave empty in local Vite dev to use the `/api` proxy.

## Mock Data & Payment Transparency

- Product catalog and order handling use an in-memory mock layer inside `backend/src/`.
- `POST /api/orders` performs real Zod validation and authoritative server-side total recalculation, then returns an `accepted_mock` receipt. No payment processor is connected and orders are not persisted across serverless cold starts.
