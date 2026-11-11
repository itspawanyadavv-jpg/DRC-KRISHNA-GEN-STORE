# DRC Krishna Gen Store - Run and deploy

## Cloud Deployment Guides
- **AWS EC2 Deployment**: See the complete **[AWS EC2 Deployment Guide](file:///d:/PROJECTS/RESUME%20PROJECTS/DRC%20MAIN/DRC/AWS_DEPLOYMENT_GUIDE.md)** or run `provision-aws-ec2.ps1` to launch the infrastructure and `deploy-aws-ec2.sh` on the server.
- **Azure VM Deployment**: See the dedicated **[Azure VM Deployment Guide](file:///d:/PROJECTS/RESUME%20PROJECTS/DRC%20MAIN/DRC/AZURE_DEPLOYMENT_GUIDE.md)** or run `deploy-azure-vm.sh`.

## 1. Docker delivery

Install Docker Desktop, copy the environment template, and replace the example secrets:

```powershell
Copy-Item .env.example .env
docker compose config
docker compose up --build -d
docker compose ps
Invoke-RestMethod http://localhost:8080/api/health
```

The services are:

- `db`: MySQL 8.4 with the persistent `db_data` volume.
- `backend`: Spring Boot at `localhost:8080`; starts after MySQL is healthy.
- `customer-web`: Nginx at `localhost:3000`; starts after the backend is healthy.
- `owner-web`: Nginx at `localhost:3001`; starts after the backend is healthy.

Nginx provides SPA fallback for direct routes such as `/orders/12` and proxies `/api` and `/uploads` to the backend. Uploaded images persist in `uploads_data`; the backend image directory is owned by its non-root runtime user.

Stop services without deleting data:

```powershell
docker compose down
```

Do not add `-v` unless you intentionally want to delete the database and uploads volumes.

## 2. Local development

Backend requirements: Java 17, Maven 3.9+, MySQL 8.

```powershell
cd backend
$env:DB_URL="jdbc:mysql://localhost:3306/genstore?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Kolkata"
$env:DB_USER="root"
$env:DB_PASSWORD="your-local-password"
mvn spring-boot:run
```

Web requirements: Node.js 20.19+ (or 22.12+) and npm.

```powershell
cd customer-app
npm ci
npm run dev
```

Use http://localhost:5173. Vite forwards API and upload paths to port 8080. If the frontend must call another backend directly, put `VITE_API_URL=https://api.example.com` in `customer-app/.env.local`; an empty value means same origin.

Run the owner portal in another terminal:

```powershell
cd owner-app
npm ci
npm run dev
```

Use http://localhost:5174. It uses the same local API proxy. Put a different API origin in `owner-app/.env.local` only when cross-origin delivery is intentional.

## 3. Tests and build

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
```

`npm run preview` serves the local production build. The definitive production behavior is the Nginx container because it supplies API proxying and route fallback.

## 4. SMTP and password reset

Set `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SMTP_AUTH`, and `MAIL_SMTP_STARTTLS`. Set `PASSWORD_RESET_URL` to the public storefront reset route, for example:

```text
https://store.example.com/reset-password
```

When SMTP is intentionally absent in development, the backend logs the temporary reset token. Never rely on logged tokens in production.

## 5. Razorpay

Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`. In the Razorpay dashboard, configure the webhook target as:

```text
https://api.example.com/api/payments/webhook
```

The browser uses Razorpay Standard Checkout. The backend still creates orders with `POST /api/payments/create/{orderId}` and verifies successful checkout with `POST /api/payments/verify`. A dismissed or failed checkout leaves the order available for retry.

## 6. Owner portal

The owner application is a responsive React web portal:

```powershell
cd owner-app
npm ci
npm run dev
```

Use the seeded administrator credentials from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Browser push is not included because the backend currently supports Expo push tokens rather than Web Push subscriptions; the archived Expo source is retained in `owner-app-expo-backup/` for reference.

## 7. Production checklist

- Terminate HTTPS at a reverse proxy/load balancer and use secure host names.
- Use unique database, JWT, admin, SMTP, and Razorpay secrets.
- Set the exact production CORS origins if the API is also called cross-origin.
- Back up `db_data` and `uploads_data`, or move media to managed object storage.
- Test direct-route refresh, product images, owner inventory/order actions, COD, Razorpay success/dismissal/retry, cancellation, and password reset.
- Use Razorpay live keys only after test-mode acceptance.
- Monitor backend/container health and centralize logs.
- Never commit `.env`, `.env.local`, credentials, or generated test reports.
