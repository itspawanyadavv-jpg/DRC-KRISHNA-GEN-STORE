# DRC Krishna Gen Store

Full grocery-store system with React web customer and owner applications, a Spring Boot API, MySQL, persistent product-image uploads, COD, and Razorpay payments.

## Quick start (recommended)

```bash
./start.sh          # macOS / Linux
.\start.ps1         # Windows PowerShell
```

This creates `.env` if missing, builds everything and starts MySQL, the API, the store and the owner portal.
With `SEED_DEMO_DATA=true` (default in `.env.example`) a sample grocery catalogue is loaded on first run, only when the shop has no products.

| App | URL |
| --- | --- |
| Customer store | http://localhost:3000 |
| Owner portal | http://localhost:3001 (sign in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`) |
| API health | http://localhost:8080/api/health |

New public endpoint: `GET /api/store` returns delivery radius, minimum order, delivery fee and free-delivery threshold so the storefront can show them before checkout.

## Project layout

- `customer-app/` - Vite + React + TypeScript browser storefront.
- `customer-app-expo-backup/` - archived customer Expo source from before the web migration (generated folders excluded).
- `owner-app/` - Vite + React + TypeScript owner administration portal.
- `owner-app-expo-backup/` - archived owner Expo source from before the web migration (generated folders excluded).
- `backend/` - Spring Boot REST API with JWT authentication, inventory, cart, addresses, orders, payments, email reset, and image storage.
- `docker-compose.yml` - MySQL, backend, and both Nginx-served web applications.

## Fastest way to run everything

Requirements: Docker Desktop with Compose.

```powershell
Copy-Item .env.example .env
# Edit .env and replace every example secret/value.
docker compose up --build
```

Open:

- Customer store: http://localhost:3000
- Owner portal: http://localhost:3001
- Backend health: http://localhost:8080/api/health

The customer Nginx container proxies `/api` and `/uploads` to the backend, so Docker mode does not require a browser-facing API URL.

## Local development

Requirements: Node.js 20.19+ (or 22.12+) with npm, Java 17, Maven 3.9+, and a running MySQL 8 database.

Backend:

```powershell
cd backend
mvn spring-boot:run
```

Customer web app (second terminal):

```powershell
cd customer-app
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` and `/uploads` to `http://localhost:8080`.

Owner web portal (third terminal):

```powershell
cd owner-app
npm ci
npm run dev
```

Open http://localhost:5174. The owner Vite server also proxies `/api` and `/uploads` to the local backend.

## Verification

```powershell
cd customer-app
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build

cd ..\owner-app
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build

cd ..\backend
mvn test

cd ..
docker compose config
docker compose up --build
```

Playwright uses an installed Chrome browser on Windows when available. Install Playwright Chromium with `npx playwright install chromium` if Chrome is unavailable.

## Environment and payments

Copy `.env.example` to `.env` for Docker. Important values are database passwords, a long random `JWT_SECRET`, owner credentials, store coordinates, SMTP, and optional Razorpay keys.

For direct frontend deployments, copy each application's `.env.example` to its `.env.local`. Leave `VITE_API_URL` empty for same-origin proxying, or set it to a backend origin such as `http://localhost:8080`.

COD works without Razorpay. Online checkout requires `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`; configure the signed webhook at `/api/payments/webhook` using `RAZORPAY_WEBHOOK_SECRET`. Test keys should be used before switching to live mode.

Password reset requires SMTP variables and `PASSWORD_RESET_URL`. Docker defaults the reset page to `http://localhost:3000/reset-password`.

See [DEPLOYMENT.md](DEPLOYMENT.md), [customer-app/README.md](customer-app/README.md), and [owner-app/README.md](owner-app/README.md) for the detailed runbooks.
