import { apiRequest } from "./client";
import { Category } from "../types";

export const categoryApi = {
  getCategories: () => apiRequest<Category[]>("/api/categories"),

  createCategory: (name: string) =>
    apiRequest<Category>("/api/categories", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  updateCategory: (id: number, name: string) =>
    apiRequest<Category>(`/api/categories/${id}`, {
      method: "PUT",
      body: JSON.stringify({ name }),
    }),

  deleteCategory: (id: number) =>
    apiRequest<void>(`/api/categories/${id}`, {
      method: "DELETE",
    }),
};
