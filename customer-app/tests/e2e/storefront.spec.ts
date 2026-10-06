import { expect, test, type Page, type Route } from "@playwright/test";

const product = {
  id: 1,
  name: "Premium Basmati Rice",
  description: "Long-grain rice for everyday meals",
  price: 220,
  stock: 8,
  inStock: true,
  imageUrl: null,
  categoryId: 1,
  categoryName: "Rice & Grains",
};

const address = {
  id: 7,
  fullName: "Test Customer",
  phone: "9999999999",
  line1: "1 Market Road",
  line2: "",
  city: "Delhi",
  pincode: "110001",
  latitude: 28.6139,
  longitude: 77.209,
};

const cart = {
  items: [{ itemId: 3, productId: 1, name: product.name, price: 220, quantity: 1, lineTotal: 220, availableStock: 8 }],
  total: 220,
};

const order = {
  id: 101,
  status: "PLACED",
  paymentMethod: "COD",
  paymentStatus: "PENDING",
  subtotal: 220,
  deliveryFee: 30,
  total: 250,
  customerName: address.fullName,
  customerPhone: address.phone,
  deliveryAddress: `${address.line1}, ${address.city} - ${address.pincode}`,
  deliveryLatitude: address.latitude,
  deliveryLongitude: address.longitude,
  createdAt: "2026-10-02T10:00:00",
  items: [{ productId: 1, name: product.name, price: 220, quantity: 1, lineTotal: 220 }],
};

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
}

async function mockCatalog(page: Page) {
  await page.route("**/api/categories", (route) => json(route, [{ id: 1, name: "Rice & Grains" }]));
  await page.route("**/api/products?*", (route) => json(route, {
    content: [product], totalPages: 1, totalElements: 1, number: 0, size: 12, first: true, last: true,
  }));
}

async function installSession(page: Page, expired = false) {
  await page.addInitScript(({ expiry }) => {
    const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
    localStorage.setItem("drc.customer.token", `${encode({ alg: "none" })}.${encode({ exp: expiry })}.signature`);
    localStorage.setItem("drc.customer.user", JSON.stringify({ name: "Test Customer", email: "customer@example.com", role: "CUSTOMER" }));
  }, { expiry: expired ? 1_600_000_000 : 2_000_000_000 });
}

async function mockCheckoutApi(page: Page, online = false) {
  await mockCatalog(page);
  let currentOrder = { ...order, paymentMethod: online ? "ONLINE" : "COD" };
  await page.route("**/api/cart", (route) => json(route, cart));
  await page.route("**/api/addresses", (route) => json(route, [address]));
  await page.route("**/api/addresses/check?*", (route) => json(route, { distanceKm: 0.2, deliverable: true, radiusKm: 3 }));
  await page.route("**/api/orders", async (route) => {
    if (route.request().method() === "POST") return json(route, currentOrder, 201);
    return json(route, [currentOrder]);
  });
  await page.route("**/api/orders/101", (route) => json(route, currentOrder));
  await page.route("**/api/payments/create/101", (route) => json(route, {
    orderId: 101, razorpayOrderId: "order_test", amount: 25000, currency: "INR", keyId: "rzp_test_key",
  }));
  await page.route("**/api/payments/verify", (route) => {
    currentOrder = { ...currentOrder, paymentStatus: "PAID" };
    return json(route, currentOrder);
  });
}

test("public customers can browse and are asked to sign in before adding", async ({ page }) => {
  await mockCatalog(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /fresh groceries/i })).toBeVisible();
  await expect(page.getByRole("heading", { name: product.name })).toBeVisible();
  await page.getByRole("button", { name: `Add ${product.name} to cart` }).click();
  await expect(page).toHaveURL(/\/login\?returnTo=%2F/);
});

test("authenticated customer completes a COD order", async ({ page }) => {
  await installSession(page);
  await mockCheckoutApi(page);
  await page.goto("/checkout");
  await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible();
  await page.getByRole("button", { name: "Place COD order" }).click();
  await expect(page).toHaveURL(/\/orders\/101\?placed=success/);
  await expect(page.getByText("Your order has been placed successfully.")).toBeVisible();
  await expect(page.getByText("₹250.00")).toBeVisible();
});

test("authenticated customer completes browser Razorpay checkout", async ({ page }) => {
  await installSession(page);
  await page.addInitScript(() => {
    class RazorpayMock {
      private options: { handler: (result: object) => void };
      constructor(options: { handler: (result: object) => void }) { this.options = options; }
      open() { this.options.handler({ razorpay_order_id: "order_test", razorpay_payment_id: "pay_test", razorpay_signature: "signature" }); }
    }
    Object.assign(window, { Razorpay: RazorpayMock });
  });
  await mockCheckoutApi(page, true);
  await page.goto("/checkout");
  await page.getByRole("button", { name: /pay online/i }).click();
  await page.getByRole("button", { name: "Continue to payment" }).click();
  await expect(page).toHaveURL(/\/orders\/101\?payment=success/);
  await expect(page.getByText("Payment verified. Your order is confirmed.")).toBeVisible();
});

test("expired sessions return protected routes to login", async ({ page }) => {
  await installSession(page, true);
  await mockCatalog(page);
  await page.goto("/cart");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fcart/);
});

test("mobile navigation is usable at phone width", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "Mobile viewport assertion");
  await mockCatalog(page);
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Mobile quick navigation" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Cart" }).last()).toBeVisible();
});
