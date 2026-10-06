# Owner web portal

The owner application is now a browser-only Vite, React, and TypeScript administration portal. The previous Expo source is preserved at `../owner-app-expo-backup/`.

## Features

- Administrator-only JWT login with session expiry and safe protected-route redirects.
- Live dashboard metrics and operational shortcuts.
- Product search, category filtering, pagination, image upload, create/edit, stock updates, and soft deletion.
- Category create, rename, and delete workflows.
- Order filtering and backend-compatible one-step fulfilment transitions.
- Online-payment gating, COD payment marking, cancellation, delivery details, and refund completion.
- Owner password change, forgot/reset password, and logout.
- Responsive desktop sidebar and mobile navigation.

Browser push notifications are intentionally excluded because the backend notification integration uses Expo push tokens, not Web Push subscriptions.

## Architecture

```text
src/
  api/store.ts             typed backend operations
  components/              layout, route guard, modal, feedback states
  context/AuthContext.tsx  ADMIN session and global 401 handling
  lib/                     fetch client, storage, formatting, order rules
  pages/                   route-level dashboard and administration screens
  types.ts                 shared API contracts
  App.tsx                  public and protected route map
```

TanStack Query owns server state and cache invalidation. React Hook Form and Zod handle forms and validation. The shared fetch client adds the bearer token, supports JSON and empty responses, normalizes backend errors, and logs the owner out after a protected `401`.

## Local development

Requirements: Node.js 20.19+ (or 22.12+) and the backend running at `http://localhost:8080`.

```powershell
cd owner-app
npm ci
npm run dev
```

Open http://localhost:5174. Vite proxies `/api` and `/uploads` to the backend. Sign in with the backend `ADMIN_EMAIL` and `ADMIN_PASSWORD` account.

For a different backend, copy `.env.example` to `.env.local` and set:

```text
VITE_API_URL=https://api.example.com
```

Leave it empty for local proxying and same-origin production delivery.

## Tests and production build

```powershell
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
npm run preview
```

The Playwright suite exercises login, product creation, order advancement, expired sessions, and responsive navigation on desktop and mobile. It uses an installed Chrome on Windows when available; otherwise install Chromium with `npx playwright install chromium`.

## Docker

From the repository root:

```powershell
docker compose up --build owner-web
```

Open http://localhost:3001. The production Nginx container supplies SPA route fallback and proxies `/api` and `/uploads` to the backend container.
