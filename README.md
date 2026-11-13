# DRC Krishna Gen Store

> Production-grade hyperlocal grocery e-commerce and store operations platform engineered with **Java 17 / Spring Boot 3.3.4**, **React 19**, and **React Native / Expo SDK 57**, containerized with **Docker Compose** and deployed on **AWS EC2** behind a **Caddy** automated TLS reverse proxy.

---

## Architecture Overview

```
                                      INTERNET / CLIENTS
                                              │
                    ┌─────────────────────────┼─────────────────────────┐
                    │                         │                         │
             ┌──────▼──────┐           ┌──────▼──────┐           ┌──────▼──────┐
             │Customer Web │           │  Owner Web  │           │ Android App │
             │ (React 19)  │           │ (React 19)  │           │ (Expo RN 57)│
             └──────┬──────┘           └──────┬──────┘           └──────┬──────┘
                    │                         │                         │
                    └─────────────────────────┼─────────────────────────┘
                                              │ HTTPS / WSS
                                     ┌────────▼────────┐
                                     │ Caddy / Nginx   │ Reverse Proxy & TLS
                                     └────────┬────────┘
                                              │
                                     ┌────────▼────────┐
                                     │   Spring Boot   │ Port 8080
                                     │   REST API 3.3  │ Stateless JWT + RBAC
                                     └────────┬────────┘
                                              │
                                     ┌────────▼────────┐
                                     │    MySQL 8.4    │ InnoDB ACID
                                     │    Database     │ Row-Level Locks
                                     └─────────────────┘
```

---

## Repository Structure

| Directory | Technology | Description |
| :--- | :--- | :--- |
| [`backend/`](backend/) | Java 17, Spring Boot 3.3.4, Hibernate, MySQL | Multi-tier REST API with stateless JWT, role-based access control, pessimistic concurrency locking, and Razorpay payment integration. |
| [`customer-app/`](customer-app/) | React 19, Vite, TypeScript, Tailwind | Single-page customer storefront supporting catalog browsing, real-time cart, geofenced addresses, COD, and online checkout. |
| [`owner-app/`](owner-app/) | React 19, Vite, TypeScript, Tailwind | Operations and fulfillment dashboard for order management, stock adjustments, category controls, and sales metrics. |
| [`mobile/`](mobile/) | React Native 0.86, Expo SDK 57, TypeScript | Production Android application supporting dual roles: Customer shopping/order tracking and Store Owner inventory/camera uploads. |
| [`docs/`](docs/) | Markdown | Deployment guides, AWS EC2 runbooks, and release checklists. |

---

## Key Engineering Highlights

### 1. Concurrency Control & Deadlock Prevention
* **Anti-Overselling:** During checkout, items are locked using row-level pessimistic write locking (`SELECT ... FOR UPDATE` via Spring Data JPA `@Lock(LockModeType.PESSIMISTIC_WRITE)`).
* **Deadlock Elimination:** Multiple concurrent carts may contain identical products in varying orders. To eliminate classic **AB-BA deadlock cycles**, product IDs are deterministically sorted in memory before acquiring row-level database locks.
* **Concurrency Verification:** Validated via multi-threaded JUnit test suites (`@RepeatedTest(20)` using `CountDownLatch`) executing 20 concurrent checkout requests against a single inventory item.

### 2. Dual-Channel Payment Reconciliation (Razorpay)
* **Dual Ingestion:** Supports both synchronous frontend verification (`/api/payments/verify`) and asynchronous server-to-server webhook events (`/api/payments/webhook`).
* **Cryptographic Verification:** Webhook payloads are authenticated via HMAC-SHA256 signature calculation using the raw request body.
* **Automated Expiry Scheduler:** A background worker (`UnpaidOrderScheduler`) executes every 60 seconds via `TransactionTemplate` to safely restock items and cancel orders left unpaid past 30 minutes.

### 3. Native Mobile Media Upload Pipeline
* **Transport Layer:** Uses native `XMLHttpRequest` rather than React Native's `fetch` blob polyfill to ensure rock-solid multipart uploads on physical Android devices.
* **Features:** Real-time upload progress tracking (`xhr.upload.onprogress`), client-side MIME validation (JPG, JPEG, PNG, WebP), and automatic retry resilience.

---

## Quick Start (Docker Compose)

### Prerequisites
* Docker Desktop with Compose V2 installed.

### 1. Configure Environment
```bash
cp .env.example .env
# Edit .env and supply your JWT secret, admin credentials, and database passwords.
```

### 2. Launch Services
```bash
docker compose up --build
```

### 3. Access Applications

| Application | Local URL | Default Credentials |
| :--- | :--- | :--- |
| **Customer Storefront** | http://localhost:3000 | Self-registration or Demo accounts |
| **Owner Operations Portal** | http://localhost:3001 | Configured via `ADMIN_EMAIL` / `ADMIN_PASSWORD` |
| **Backend REST API** | http://localhost:8080/api/health | HTTP 200 `{"status":"UP"}` |

---

## Local Development

### Requirements
* **Java:** 17+
* **Maven:** 3.9+
* **Node.js:** 20.19+ or 22.12+ (with npm)
* **MySQL:** 8.0+

### Backend Service
```bash
cd backend
mvn spring-boot:run
```
The REST API starts on `http://localhost:8080`.

### Customer Web App
```bash
cd customer-app
npm ci
npm run dev
```
Runs at `http://localhost:5173`. Vite proxies `/api` and `/uploads` to `http://localhost:8080`.

### Owner Web App
```bash
cd owner-app
npm ci
npm run dev
```
Runs at `http://localhost:5174`. Proxies `/api` and `/uploads` to the local backend.

### Android Mobile App
```bash
cd mobile
npm install
npx expo start --android
```

---

## Verification & Test Suites

Run the full verification suite across all subprojects:

```bash
# 1. Customer Web Application (Typecheck, Lint, Unit, and E2E)
cd customer-app
npm run typecheck && npm run lint && npm test && npm run test:e2e && npm run build

# 2. Owner Web Application (Typecheck, Lint, Unit, and E2E)
cd ../owner-app
npm run typecheck && npm run lint && npm test && npm run test:e2e && npm run build

# 3. Android Mobile Application (Unit Tests)
cd ../mobile
npm test

# 4. Spring Boot Backend (Unit & Integration Tests)
cd ../backend
mvn test
```

---

## Production Deployment

Production deployment is fully containerized with automated TLS certificates:

* **Deployment Architecture & Runbook:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
* **AWS EC2 Step-by-Step Guide:** [docs/AWS_DEPLOYMENT_GUIDE.md](docs/AWS_DEPLOYMENT_GUIDE.md)
* **Pre-Launch Checklist:** [docs/RELEASE_CHECKLIST.md](docs/RELEASE_CHECKLIST.md)

To deploy on an AWS EC2 Ubuntu instance:
```bash
chmod +x deploy-aws-ec2.sh
sudo ./deploy-aws-ec2.sh
```

---

## License

This project is licensed under the MIT License.
