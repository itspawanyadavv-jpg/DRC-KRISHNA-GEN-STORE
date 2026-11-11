import { expect, test, type Page, type Route } from "@playwright/test";

const owner = {
  name: "Store Owner",
  email: "itspawanyadavv@gmail.com",
  role: "ADMIN",
};

const category = { id: 1, name: "Rice & Grains" };
const initialProduct = {
  id: 1,
  name: "Premium Basmati Rice",
  description: "Long-grain rice",
  price: 220,
  stock: 8,
  inStock: true,
  imageUrl: null,
  categoryId: category.id,
  categoryName: category.name,
};

const initialOrder = {
  id: 101,
  status: "PLACED",
  paymentMethod: "COD",
  paymentStatus: "PENDING",
  subtotal: 440,
  deliveryFee: 30,
  total: 470,
  customerName: "Test Customer",
  customerPhone: "9999999999",
  deliveryAddress: "1 Market Road, Jaipur - 302001",
  deliveryLatitude: 26.9124,
  deliveryLongitude: 75.7873,
  createdAt: "2026-10-02T10:00:00Z",
  items: [{ productId: 1, name: initialProduct.name, price: 220, quantity: 2, lineTotal: 440 }],
};

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
}

function makeToken(expiry = 2_000_000_000) {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${encode({ alg: "none" })}.${encode({ exp: expiry })}.signature`;
}

async function installSession(page: Page, expired = false) {
  await page.addInitScript(({ user, token }) => {
    localStorage.setItem("drc.owner.token", token);
    localStorage.setItem("drc.owner.user", JSON.stringify(user));
  }, { user: owner, token: makeToken(expired ? 1_600_000_000 : 2_000_000_000) });
}

async function mockDashboard(page: Page) {
  await page.route("**/api/admin/dashboard", (route) => json(route, {
    todaySales: 1_280,
    todayOrders: 4,
    pendingOrders: 2,
    totalProducts: 18,
    lowStockProducts: 3,
    outOfStockProducts: 1,
  }));
}

test("administrator signs in and reaches the live dashboard", async ({ page }) => {
  await mockDashboard(page);
  await page.route("**/api/auth/login", (route) => json(route, {
    ...owner,
    token: makeToken(),
  }));

  await page.goto("/login");
  await page.getByLabel("Email address").fill(owner.email);
  await page.getByLabel("Password").fill("StrongPassword123!");
  await page.getByRole("button", { name: "Sign in to owner portal" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Today at a glance" })).toBeVisible();
  await expect(page.getByText("₹1,280.00")).toBeVisible();
});

test("owner creates a product from the web inventory screen", async ({ page }) => {
  await installSession(page);
  let products = [initialProduct];
  await page.route("**/api/categories", (route) => json(route, [category]));
  await page.route("**/api/products?*", (route) => json(route, {
    content: products,
    totalPages: 1,
    totalElements: products.length,
    number: 0,
    size: 20,
    first: true,
    last: true,
  }));
  await page.route("**/api/products", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    const input = route.request().postDataJSON();
    const created = { ...input, id: 2, inStock: true, categoryName: category.name };
    products = [...products, created];
    return json(route, created, 201);
  });

  await page.goto("/products");
  await page.getByRole("button", { name: "Add product" }).click();
  const dialog = page.getByRole("dialog", { name: "Add product" });
  await dialog.getByLabel("Product name").fill("Fresh Atta");
  await dialog.getByLabel("Price (₹)").fill("180");
  await dialog.getByLabel("Stock quantity").fill("12");
  await dialog.locator('select[name="categoryId"]').selectOption("1");
  await dialog.getByLabel("Description").fill("Whole wheat flour");
  await dialog.getByRole("button", { name: "Create product" }).click();

  await expect(page.getByRole("heading", { name: "Fresh Atta" })).toBeVisible();
  await expect(page.getByText("12 in stock")).toBeVisible();
});

test("owner advances an order by one valid fulfilment step", async ({ page }) => {
  await installSession(page);
  let order = { ...initialOrder };
  await page.route("**/api/admin/orders**", async (route) => {
    const request = route.request();
    if (request.method() === "PATCH") {
      const input = request.postDataJSON();
      order = { ...order, status: input.status };
      return json(route, order);
    }
    return json(route, [order]);
  });

  await page.goto("/orders");
  await expect(page.getByText("Order #101")).toBeVisible();
  const orderCard = page.getByRole("article").filter({ hasText: "Order #101" });
  await orderCard.getByRole("button", { name: "Accepted", exact: true }).click();

  await expect(orderCard.locator(".status")).toHaveText("Accepted");
  await expect(orderCard.getByRole("button", { name: "Packing", exact: true })).toBeEnabled();
});

test("expired owner sessions preserve the protected return route", async ({ page }) => {
  await installSession(page, true);
  await page.goto("/orders?status=PLACED");
  await expect(page).toHaveURL(/\/login\?returnTo=%2Forders%3Fstatus%3DPLACED/);
});

test("mobile owner navigation opens and reaches inventory", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "Mobile viewport assertion");
  await installSession(page);
  await mockDashboard(page);
  await page.route("**/api/categories", (route) => json(route, [category]));
  await page.route("**/api/products?*", (route) => json(route, {
    content: [initialProduct], totalPages: 1, totalElements: 1, number: 0, size: 20, first: true, last: true,
  }));

  await page.goto("/");
  await page.getByRole("button", { name: "Open navigation" }).click();
  const navigation = page.getByRole("navigation", { name: "Owner navigation" });
  await expect(navigation).toBeVisible();
  await navigation.getByRole("link", { name: "Products", exact: true }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole("heading", { name: "Products & inventory", level: 2 })).toBeVisible();
});
