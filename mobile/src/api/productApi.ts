import { apiRequest } from "./client";
import { PageResponse, Product, ProductInput } from "../types";

export interface ProductFilters {
  q?: string;
  categoryId?: number;
  page?: number;
  size?: number;
}

export const productApi = {
  getProducts: (filters: ProductFilters = {}) => {
    const params = new URLSearchParams({
      page: String(filters.page ?? 0),
      size: String(filters.size ?? 20),
    });
    if (filters.q?.trim()) {
      params.set("q", filters.q.trim());
    }
    if (filters.categoryId) {
      params.set("categoryId", String(filters.categoryId));
    }
    return apiRequest<PageResponse<Product>>(`/api/products?${params.toString()}`);
  },

  getProduct: (id: number) => apiRequest<Product>(`/api/products/${id}`),

  createProduct: (body: ProductInput) =>
    apiRequest<Product>("/api/products", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  updateProduct: (id: number, body: ProductInput) =>
    apiRequest<Product>(`/api/products/${id}`, {
      method: "PUT",
      body: JSON.stringify(body),
    }),

  deleteProduct: (id: number) =>
    apiRequest<void>(`/api/products/${id}`, {
      method: "DELETE",
    }),
};
