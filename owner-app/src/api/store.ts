import { apiRequest } from "../lib/api";
import type {
  AdminAnalytics,
  AuthResponse,
  Category,
  Coupon,
  CouponInput,
  CustomerSummary,
  Dashboard,
  Delivery,
  InventoryAnalytics,
  InventoryMovement,
  InventorySettingsInput,
  InventorySummary,
  Order,
  OrderStatus,
  PageResponse,
  Product,
  ProductInput,
  ProductInventory,
  StockAdjustmentInput,
  StockStatus,
} from "../types";

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  forgotPassword: (email: string) =>
    apiRequest<void>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, newPassword: string) =>
    apiRequest<void>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<void>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

export const getDashboard = () => apiRequest<Dashboard>("/api/admin/dashboard");

export function getProducts(
  filters: { q?: string; categoryId?: number; page?: number; sort?: "name" | "newest" } = {},
) {
  const parameters = new URLSearchParams({
    page: String(filters.page ?? 0),
    size: "20",
  });
  if (filters.q?.trim()) parameters.set("q", filters.q.trim());
  if (filters.categoryId)
    parameters.set("categoryId", String(filters.categoryId));
  if (filters.sort) parameters.set("sort", filters.sort);
  return apiRequest<PageResponse<Product>>(`/api/products?${parameters}`);
}

export const createProduct = (body: ProductInput) =>
  apiRequest<Product>("/api/products", {
    method: "POST",
    body: JSON.stringify(body),
  });
export const updateProduct = (id: number, body: ProductInput) =>
  apiRequest<Product>(`/api/products/${id}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
export const hideProduct = (id: number) =>
  apiRequest<void>(`/api/products/${id}`, { method: "DELETE" });

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const response = await apiRequest<{ url: string }>("/api/media/images", {
    method: "POST",
    body: form,
  });
  return response.url;
}

export const getCategories = () => apiRequest<Category[]>("/api/categories");
export const createCategory = (name: string) =>
  apiRequest<Category>("/api/categories", {
    method: "POST",
    body: JSON.stringify({ name }),
  });
export const updateCategory = (id: number, name: string) =>
  apiRequest<Category>(`/api/categories/${id}`, {
    method: "PUT",
    body: JSON.stringify({ name }),
  });
export const deleteCategory = (id: number) =>
  apiRequest<void>(`/api/categories/${id}`, { method: "DELETE" });

export function getOrders(status?: OrderStatus) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiRequest<Order[]>(`/api/admin/orders${query}`);
}
export const getRefundPendingOrders = () =>
  apiRequest<Order[]>("/api/admin/orders/refund-pending");
export const updateOrderStatus = (id: number, status: OrderStatus) =>
  apiRequest<Order>(`/api/admin/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
export const markCodPaid = (id: number) =>
  apiRequest<Order>(`/api/admin/orders/${id}/paid`, { method: "POST" });
export const markRefunded = (id: number) =>
  apiRequest<Order>(`/api/admin/orders/${id}/refunded`, { method: "POST" });
export const getDelivery = (id: number) =>
  apiRequest<Delivery>(`/api/admin/orders/${id}/delivery`);

export const getAdminOrder = (id: number) =>
  apiRequest<Order>(`/api/admin/orders/${id}`);

// --- Smart Inventory APIs ---
export const getInventorySummary = () =>
  apiRequest<InventorySummary>("/api/admin/inventory/summary");

export function getInventoryProducts(
  filters: {
    q?: string;
    categoryId?: number;
    status?: StockStatus;
    sortBy?: string;
    page?: number;
    size?: number;
  } = {},
) {
  const parameters = new URLSearchParams({
    page: String(filters.page ?? 0),
    size: String(filters.size ?? 20),
  });
  if (filters.q?.trim()) parameters.set("q", filters.q.trim());
  if (filters.categoryId) parameters.set("categoryId", String(filters.categoryId));
  if (filters.status) parameters.set("status", filters.status);
  if (filters.sortBy) parameters.set("sortBy", filters.sortBy);
  return apiRequest<PageResponse<ProductInventory>>(`/api/admin/inventory/products?${parameters}`);
}

export const getLowStockProducts = () =>
  apiRequest<ProductInventory[]>("/api/admin/inventory/low-stock");

export const adjustStock = (productId: number, body: StockAdjustmentInput) =>
  apiRequest<ProductInventory>(`/api/admin/inventory/${productId}/adjust`, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const updateInventorySettings = (productId: number, body: InventorySettingsInput) =>
  apiRequest<ProductInventory>(`/api/admin/inventory/${productId}/settings`, {
    method: "PUT",
    body: JSON.stringify(body),
  });

export function getInventoryMovements(productId: number, page = 0, size = 15) {
  return apiRequest<PageResponse<InventoryMovement>>(
    `/api/admin/inventory/${productId}/movements?page=${page}&size=${size}`,
  );
}

export const getInventoryAnalytics = () =>
  apiRequest<InventoryAnalytics>("/api/admin/inventory/analytics");


export const getAnalytics = () => apiRequest<AdminAnalytics>("/api/admin/analytics");
export const getCustomers = () => apiRequest<CustomerSummary[]>("/api/admin/customers");
export const getCoupons = () => apiRequest<Coupon[]>("/api/admin/coupons");
export const createCoupon = (body: CouponInput) =>
  apiRequest<Coupon>("/api/admin/coupons", { method: "POST", body: JSON.stringify(body) });
export const updateCoupon = (id: number, body: CouponInput) =>
  apiRequest<Coupon>(`/api/admin/coupons/${id}`, { method: "PUT", body: JSON.stringify(body) });
export const deleteCoupon = (id: number) =>
  apiRequest<void>(`/api/admin/coupons/${id}`, { method: "DELETE" });
