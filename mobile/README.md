# DRC Krishna Gen Store — Android Mobile Application

Production-ready Android mobile application for **DRC Krishna Gen Store** built with React Native, Expo SDK 57, and TypeScript.

Operating simultaneously alongside the existing web customer storefront and owner portal against the unified Spring Boot REST API & MySQL database.

---

## Architecture Overview

```text
               Unified Spring Boot REST API (Port 8080)
               ├── JWT Authentication (/api/auth)
               ├── Products & Media Uploads (/api/products, /api/media)
               ├── Categories (/api/categories)
               ├── Cart Management (/api/cart)
               ├── Orders & Tracking (/api/orders)
               ├── Payment Gateway / Razorpay (/api/payments)
               ├── Store Geofencing & Address Validation (/api/addresses, /api/store)
               ├── Push Notifications (/api/notifications)
               └── Owner Portal Administration (/api/admin)
                                │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
 ┌──────▼──────┐         ┌──────▼──────┐         ┌──────▼──────┐
 │Customer App │         │  Owner App  │         │  Existing   │
 │  (Android)  │         │  (Android)  │         │  Web Apps   │
 └─────────────┘         └─────────────┘         └─────────────┘
```

---

## Features

### 🛒 Customer Mobile Experience
- **Authentication**: Register with 10-digit phone validation, login, forgot password, reset password with email token, change password.
- **Storefront & Discovery**: Browse fresh groceries, live category chips, search by keyword, view product stock and prices.
- **Cart Management**: Add to cart, adjust quantities (+ / −), minimum order value check, live progress bar to unlock FREE delivery threshold.
- **Addresses & Geofencing**: Save multiple addresses, verify delivery range against the store's delivery radius.
- **Checkout & Payments**: Cash on Delivery (COD) and Online Payment via Razorpay standard WebView checkout with cryptographic backend signature verification.
- **Order Tracking**: Step-by-step visual tracker (`Placed` ➔ `Confirmed` ➔ `Packing` ➔ `Out for Delivery` ➔ `Delivered`), order history, and self-cancellation for placed orders.
- **Push Notifications**: Automatic push token registration with backend on login.

### 👑 Owner Mobile Administration
- **Operational Dashboard**: Today's sales, orders today, pending orders requiring action, active inventory, low stock alert counter, out-of-stock alert counter.
- **Order Pipeline**: Filter orders by status (`PLACED`, `ACCEPTED`, `PACKING`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`).
- **One-Tap Actions**: Accept new orders, advance to packing, dispatch for delivery, mark delivered, collect COD cash payments, or process refunds for cancelled orders.
- **Product & Stock Management**: Add new products, edit existing items, real-time stock updates, hide/disable products.
- **Photo Upload**: Take pictures or choose from device gallery with `expo-image-picker`, uploaded directly to `/api/media/images`.
- **Aisle / Category Management**: Create, edit, and delete store categories.

---

## Getting Started

### 1. Install Dependencies

```bash
cd mobile
npm install
```

### 2. Environment Configuration

Copy the example environment file:

```bash
cp .env.example .env
```

Set `EXPO_PUBLIC_API_URL` according to your test target:

| Target | `EXPO_PUBLIC_API_URL` |
| --- | --- |
| **Android Emulator** | `http://10.0.2.2:8080` (Default) |
| **Physical Phone (Expo Go / APK)** | `http://<YOUR_PC_LAN_IP>:8080` (e.g. `http://192.168.1.15:8080`) |
| **Production Server** | `https://api.yourdomain.com` |

---

## Running the App

### Start Expo Development Server
```bash
npx expo start
```

### Launch on Android Emulator
```bash
npx expo start --android
```

Or run directly native:
```bash
npx expo run:android
```

---

## Production Android Builds

### EAS Build (Cloud)
To build an Android App Bundle (`.aab`) for Google Play Store:

```bash
# Preview build (standalone APK for direct phone testing)
npx eas build --profile preview --platform android

# Production build (.aab for Google Play Store upload)
npx eas build --profile production --platform android
```

### Local Native Gradle Build
The native Android project is prebuilt under `mobile/android/`:

```bash
cd android
./gradlew bundleRelease
```
The output `.aab` will be generated in `android/app/build/outputs/bundle/release/app-release.aab`.

---

## Code Quality & Verification

```bash
# Typecheck
npm run typecheck

# Unit tests
npm test
```
