import { apiRequest } from "./api";

export async function getDashboard() { return apiRequest("/api/admin/dashboard"); }
export async function getOrders(status) {
  return apiRequest(status ? `/api/admin/orders?status=${status}` : "/api/admin/orders");
}
export async function updateOrderStatus(orderId, status) {
  return apiRequest(`/api/admin/orders/${orderId}/status`, {
    method: "PATCH", body: JSON.stringify({ status })
  });
}

export const registerPushToken = (expoPushToken) => apiRequest("/api/notifications/push-token", {method:"POST", body:JSON.stringify({expoPushToken})});
