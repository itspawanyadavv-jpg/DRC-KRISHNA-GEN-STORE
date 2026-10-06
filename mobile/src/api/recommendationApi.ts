import { apiRequest } from "./client";
import type { ProductRecommendation } from "../types";

export const recommendationApi = {
  getPersonalizedRecommendations: (limit = 6) =>
    apiRequest<ProductRecommendation[]>(`/api/recommendations?limit=${limit}`),

  getBuyAgain: (limit = 6) =>
    apiRequest<ProductRecommendation[]>(`/api/recommendations/buy-again?limit=${limit}`),

  getFrequentlyBoughtTogether: (productId: number, limit = 4) =>
    apiRequest<ProductRecommendation[]>(
      `/api/recommendations/frequently-bought-together?productId=${productId}&limit=${limit}`,
    ),

  getSimilarProducts: (productId: number, limit = 4) =>
    apiRequest<ProductRecommendation[]>(
      `/api/recommendations/similar/${productId}?limit=${limit}`,
    ),

  trackInteraction: (
    productId?: number,
    interactionType: "VIEW" | "SEARCH" | "ADD_TO_CART" | "PURCHASE" = "VIEW",
    searchQuery?: string,
    quantity?: number,
  ) =>
    apiRequest<void>("/api/recommendations/track", {
      method: "POST",
      body: JSON.stringify({
        productId,
        interactionType,
        searchQuery,
        quantity,
      }),
    }),
};
