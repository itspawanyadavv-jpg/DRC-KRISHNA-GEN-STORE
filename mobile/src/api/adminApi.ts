import { apiRequest } from "./client";
import { Dashboard, Delivery, Order, OrderStatus } from "../types";

export const adminApi = {
  getDashboard: () => apiRequest<Dashboard>("/api/admin/dashboard"),

  getAllOrders: (status?: OrderStatus) => {
    const query = status ? `?status=${encodeURIComponent(status)}` : "";
    return apiRequest<Order[]>(`/api/admin/orders${query}`);
  },

  getAdminOrder: (id: number) => apiRequest<Order>(`/api/admin/orders/${id}`),

  getRefundPendingOrders: () =>
    apiRequest<Order[]>("/api/admin/orders/refund-pending"),

  updateOrderStatus: (id: number, status: OrderStatus) =>
    apiRequest<Order>(`/api/admin/orders/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  markCodPaid: (id: number) =>
    apiRequest<Order>(`/api/admin/orders/${id}/paid`, {
      method: "POST",
    }),

  markRefunded: (id: number) =>
    apiRequest<Order>(`/api/admin/orders/${id}/refunded`, {
      method: "POST",
    }),

  getDelivery: (id: number) =>
    apiRequest<Delivery>(`/api/admin/orders/${id}/delivery`),
};
