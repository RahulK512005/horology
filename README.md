# HOROLOGY

HOROLOGY is a full-stack watch store split into separate `frontend/` (Next.js) and `backend/` (Express, TypeScript, Prisma, and PostgreSQL) applications. The seeded catalog contains 20 fictional watches. Prices are in INR.

## 1. Folder structure

- `backend/` — Standalone Express + Prisma REST API server (default port `4000`)
  - `src/server.ts` & `src/app.ts` — Express server, CORS, JSON/raw body parsing, and route registration
  - `src/routes/` — API endpoints for auth, account, catalog, cart, wishlist, checkout, admin, contact, newsletter, and Razorpay webhooks
  - `src/lib/` — Server-side authentication, validation, commerce, and database helpers
  - `prisma/` — Database schema, migration history, and demo catalog seed
  - `scripts/` — Local PostgreSQL helper, admin promotion, and demo setup scripts
- `frontend/` — Standalone Next.js App Router storefront (default port `3000`)
  - `app/` — Pages and layouts (`/` storefront, `/shop`, `/watches/[slug]`, `/cart`, `/checkout`, `/account`, `/admin`, etc.)
  - `components/` — Reusable UI components and `ShopProvider`
  - `lib/` — Frontend API client (`backend.ts`), formatting/filtering (`storefront.ts`), and shared types (`types.ts`)
  - `public/images/` — Local WebP product and campaign imagery
  - `next.config.ts` — Proxies `/api/*` requests to `BACKEND_URL`

## 2. Run the store

Install Node.js 22.12+ and PostgreSQL.

### Start the backend

```powershell
cd backend
npm ci
node scripts/local-postgres.mjs
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

On Windows the local database helper can find PostgreSQL in its standard installation folder. Set `PG_BIN` to PostgreSQL's bin directory if needed. To use an existing PostgreSQL instance, copy `backend/.env.example` to `backend/.env`, set `DATABASE_URL` to a dedicated empty database, and skip the local database helper.

### Start the frontend

In a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000. By default `frontend` connects to the backend at `http://localhost:4000` (configurable via `BACKEND_URL` in `frontend/.env`).

## 3. Set up admin and external services

Register a regular account, run `npm run admin:create -- your-email@example.com` from the root or `backend/` folder, then sign in again and visit `/admin`.

For two local demo sign-ins, run `node --env-file=.env scripts/setup-demo.mjs` inside `backend/` with the isolated project database running.

- Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in `backend/.env` for test checkout.
- Set `SMTP_URL`, `MAIL_FROM`, and `APP_URL` in `backend/.env` to enable password-reset email.
- Set the three `CLOUDINARY_*` variables in `backend/.env` to enable admin image uploads.

## 4. Verify and build

From the root directory:

```powershell
npm run typecheck
npm run build
```

Or per package:

```powershell
cd backend; npm run typecheck; npm run build; npm start
cd frontend; npm run typecheck; npm run build; npm start
```
