import { apiRequest } from "./client";
import type {
  InventoryAnalytics,
  InventoryMovement,
  InventorySettingsInput,
  InventorySummary,
  PageResponse,
  ProductInventory,
  StockAdjustmentInput,
  StockStatus,
} from "../types";

export const inventoryApi = {
  getInventorySummary: () =>
    apiRequest<InventorySummary>("/api/admin/inventory/summary"),

  getInventoryProducts: (params: {
    q?: string;
    categoryId?: number;
    status?: StockStatus;
    sortBy?: string;
    page?: number;
    size?: number;
  } = {}) => {
    const query = new URLSearchParams({
      page: String(params.page ?? 0),
      size: String(params.size ?? 20),
    });
    if (params.q?.trim()) query.set("q", params.q.trim());
    if (params.categoryId) query.set("categoryId", String(params.categoryId));
    if (params.status) query.set("status", params.status);
    if (params.sortBy) query.set("sortBy", params.sortBy);
    return apiRequest<PageResponse<ProductInventory>>(`/api/admin/inventory/products?${query.toString()}`);
  },

  getLowStockProducts: () =>
    apiRequest<ProductInventory[]>("/api/admin/inventory/low-stock"),

  adjustStock: (productId: number, data: StockAdjustmentInput) =>
    apiRequest<ProductInventory>(`/api/admin/inventory/${productId}/adjust`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateInventorySettings: (productId: number, data: InventorySettingsInput) =>
    apiRequest<ProductInventory>(`/api/admin/inventory/${productId}/settings`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  getInventoryMovements: (productId: number, page = 0, size = 15) =>
    apiRequest<PageResponse<InventoryMovement>>(
      `/api/admin/inventory/${productId}/movements?page=${page}&size=${size}`,
    ),

  getInventoryAnalytics: () =>
    apiRequest<InventoryAnalytics>("/api/admin/inventory/analytics"),
};
