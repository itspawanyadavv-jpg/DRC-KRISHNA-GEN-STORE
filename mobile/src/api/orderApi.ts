import { apiRequest } from "./client";
import { Cart, Order, PaymentMethod } from "../types";

export const orderApi = {
  placeOrder: (addressId: number, paymentMethod: PaymentMethod, couponCode?: string) =>
    apiRequest<Order>("/api/orders", {
      method: "POST",
      body: JSON.stringify({
        addressId,
        paymentMethod,
        couponCode: couponCode?.trim() || undefined,
      }),
    }),

  getMyOrders: () => apiRequest<Order[]>("/api/orders"),

  getMyOrder: (id: number) => apiRequest<Order>(`/api/orders/${id}`),

  cancelMyOrder: (id: number) =>
    apiRequest<Order>(`/api/orders/${id}/cancel`, {
      method: "POST",
    }),

  reorder: (id: number) =>
    apiRequest<Cart>(`/api/orders/${id}/reorder`, {
      method: "POST",
    }),
};
