# Customer web storefront

Vite + React + TypeScript single-page application for DRC Krishna Gen Store.

## Architecture

```text
src/
  api/store.ts             Typed endpoint functions
  components/              Layout, route guards, feedback states
  context/AuthContext.tsx  Session restoration and auth actions
  lib/                     Fetch client, storage, Razorpay, formatting
  pages/                   Route-level customer features
  types.ts                 API/domain models
tests/e2e/                 Playwright customer journeys
```

TanStack Query owns server state and cache invalidation. React Hook Form and Zod own form state/validation. `AuthContext` stores the JWT and user in namespaced local-storage keys and rejects expired tokens at startup. `apiRequest` attaches Bearer authentication, accepts JSON or empty `204` responses, normalizes backend errors, and clears the session after a protected `401`.

## Routes

Public: `/`, `/login`, `/register`, `/forgot-password`, `/reset-password?token=...`.

Authenticated: `/cart`, `/checkout`, `/addresses`, `/orders`, `/orders/:orderId`, `/profile`.

## Commands

```powershell
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run preview
```

Development runs at http://localhost:5173. Vite proxies `/api` and `/uploads` to `http://localhost:8080`.

## Environment

Create `.env.local` only when needed:

```text
VITE_API_URL=
```

Empty means same-origin requests, used by the Nginx/Docker deployment. For a separately hosted API, supply its origin without a trailing slash.

## Docker

From the repository root:

```powershell
Copy-Item .env.example .env
docker compose up --build
```

Open http://localhost:3000. The multi-stage image builds static assets and serves them with Nginx. Nginx proxies API/media traffic and falls back to `index.html` for client-side routes.

## Razorpay

The frontend dynamically loads Razorpay Standard Checkout after the backend creates the payment. Configure the key and secret in the backend/root `.env`; no secret belongs in this Vite app. Success is verified by the backend before navigation to order details. Dismissed/failed payments remain retryable from the order page.

## Browser support and tests

The layout is responsive down to phone widths and includes desktop navigation plus mobile bottom navigation. Vitest/Testing Library cover API/session/route/reset behavior. Playwright covers product browsing, authentication redirects, COD, mocked Razorpay, expired sessions, and responsive navigation.
