import { apiRequest } from "./api";

export async function getProducts({ q = "", categoryId = "", page = 0 } = {}) {
  const params = new URLSearchParams({ page: String(page), size: "50" });
  if (q.trim()) params.set("q", q.trim());
  if (categoryId) params.set("categoryId", String(categoryId));
  return apiRequest(`/api/products?${params.toString()}`);
}
export const getCategories = () => apiRequest("/api/categories");

export const getCart = () => apiRequest("/api/cart");
export const addToCart = (productId, quantity = 1) => apiRequest("/api/cart/items", {
  method: "POST", body: JSON.stringify({ productId, quantity })
});
export const updateCartItem = (itemId, quantity) => apiRequest(`/api/cart/items/${itemId}`, {
  method: "PUT", body: JSON.stringify({ quantity })
});
export const clearCart = () => apiRequest("/api/cart", { method: "DELETE" });

export const getAddresses = () => apiRequest("/api/addresses");
export const addAddress = (body) => apiRequest("/api/addresses", {
  method: "POST", body: JSON.stringify(body)
});
export const deleteAddress = (id) => apiRequest(`/api/addresses/${id}`, { method: "DELETE" });

export const placeOrder = (addressId, paymentMethod = "COD") => apiRequest("/api/orders", {
  method: "POST", body: JSON.stringify({ addressId, paymentMethod })
});
export const getOrders = () => apiRequest("/api/orders");
export const getOrder = (id) => apiRequest(`/api/orders/${id}`);
export const cancelOrder = (id) => apiRequest(`/api/orders/${id}/cancel`, { method: "POST" });

export const checkDelivery = (lat, lng) =>
  apiRequest(`/api/addresses/check?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);

export const createPayment = (orderId) => apiRequest(`/api/payments/create/${orderId}`, {method:"POST"});
export const verifyPayment = (body) => apiRequest("/api/payments/verify", {method:"POST", body:JSON.stringify(body)});
export const changePassword = (currentPassword,newPassword) => apiRequest("/api/auth/change-password", {method:"POST", body:JSON.stringify({currentPassword,newPassword})});

export const registerPushToken = (expoPushToken) => apiRequest("/api/notifications/push-token", {method:"POST", body:JSON.stringify({expoPushToken})});
