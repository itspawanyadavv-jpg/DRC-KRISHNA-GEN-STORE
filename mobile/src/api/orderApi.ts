import { apiRequest } from "./client";
import { Order, PaymentMethod } from "../types";

export const orderApi = {
  placeOrder: (addressId: number, paymentMethod: PaymentMethod) =>
    apiRequest<Order>("/api/orders", {
      method: "POST",
      body: JSON.stringify({ addressId, paymentMethod }),
    }),

  getMyOrders: () => apiRequest<Order[]>("/api/orders"),

  getMyOrder: (id: number) => apiRequest<Order>(`/api/orders/${id}`),

  cancelMyOrder: (id: number) =>
    apiRequest<Order>(`/api/orders/${id}/cancel`, {
      method: "POST",
    }),
};
