import { apiRequest } from "./client";
import { Product } from "../types";

export const favoriteApi = {
  getFavorites: () => apiRequest<Product[]>("/api/favorites"),
  addFavorite: (productId: number) =>
    apiRequest<Product[]>(`/api/favorites/${productId}`, { method: "POST" }),
  removeFavorite: (productId: number) =>
    apiRequest<Product[]>(`/api/favorites/${productId}`, { method: "DELETE" }),
};
