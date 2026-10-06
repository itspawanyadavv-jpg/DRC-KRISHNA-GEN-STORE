# DRC Krishna Gen Store - Frontends

Both active clients are Vite, React, and TypeScript browser applications:

- `customer-app/` is the public storefront on local port 5173 and Docker port 3000.
- `owner-app/` is the administrator portal on local port 5174 and Docker port 3001.
- `customer-app-expo-backup/` and `owner-app-expo-backup/` preserve the earlier Expo sources.

## Customer storefront

Public visitors can browse, search, and filter products. Authenticated customers can manage their cart, delivery addresses, COD/Razorpay checkout, orders, cancellations, profile, and passwords.

```powershell
cd customer-app
npm ci
npm run dev
```

Open http://localhost:5173. See `customer-app/README.md` for architecture and tests.

## Owner portal

Administrators can view store metrics, manage products/categories/images/stock, process orders, mark COD payments, and complete refunds.

```powershell
cd owner-app
npm ci
npm run dev
```

Open http://localhost:5174 and use the administrator configured by the backend `ADMIN_EMAIL` and `ADMIN_PASSWORD` values. See `owner-app/README.md` for architecture and tests.

Both development servers proxy `/api` and `/uploads` to `http://localhost:8080`. In Docker, each Nginx container proxies those paths to the backend service, so `VITE_API_URL` should remain empty.
