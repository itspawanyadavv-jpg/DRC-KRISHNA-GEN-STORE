import { apiRequest } from "./client";
import { Cart } from "../types";

export const cartApi = {
  getCart: () => apiRequest<Cart>("/api/cart"),

  addToCart: (productId: number, quantity = 1, variantId?: number) =>
    apiRequest<Cart>("/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId, quantity, variantId }),
    }),

  updateCartItem: (itemId: number, quantity: number) =>
    apiRequest<Cart>(`/api/cart/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify({ quantity }),
    }),

  clearCart: () =>
    apiRequest<Cart>("/api/cart", {
      method: "DELETE",
    }),
};
