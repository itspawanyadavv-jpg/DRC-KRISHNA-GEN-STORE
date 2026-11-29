import { apiRequest } from "../lib/api";
import type {
  Address,
  AddressInput,
  AuthResponse,
  Cart,
  Category,
  Coupon,
  CouponValidation,
  DeliveryCheck,
  Order,
  PageResponse,
  PaymentMethod,
  PaymentSession,
  Product,
  ProductRecommendation,
  RazorpayResult,
  StoreInfo,
} from "../types";

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  loginWithGoogle: (idToken?: string, accessToken?: string) =>
    apiRequest<AuthResponse>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ idToken, accessToken }),
    }),
  register: (name: string, email: string, phone: string, password: string) =>
    apiRequest<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, phone, password }),
    }),
  forgotPassword: (email: string) =>
    apiRequest<void>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, newPassword: string) =>
    apiRequest<void>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    }),
  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<void>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};

export function getProducts(filters: { q?: string; categoryId?: number; page?: number; size?: number } = {}) {
  const parameters = new URLSearchParams({
    page: String(filters.page ?? 0),
    size: String(filters.size ?? 12),
  });
  if (filters.q?.trim()) parameters.set("q", filters.q.trim());
  if (filters.categoryId) parameters.set("categoryId", String(filters.categoryId));
  return apiRequest<PageResponse<Product>>(`/api/products?${parameters}`);
}

export const getProduct = (id: number) => apiRequest<Product>(`/api/products/${id}`);

export const getCategories = () => apiRequest<Category[]>("/api/categories");
export const getCart = () => apiRequest<Cart>("/api/cart");
export const addToCart = (productId: number, quantity = 1) =>
  apiRequest<Cart>("/api/cart/items", {
    method: "POST",
    body: JSON.stringify({ productId, quantity }),
  });
export const updateCartItem = (itemId: number, quantity: number) =>
  apiRequest<Cart>(`/api/cart/items/${itemId}`, {
    method: "PUT",
    body: JSON.stringify({ quantity }),
  });
export const clearCart = () => apiRequest<Cart>("/api/cart", { method: "DELETE" });

export const getAddresses = () => apiRequest<Address[]>("/api/addresses");
export const addAddress = (address: AddressInput) =>
  apiRequest<Address>("/api/addresses", {
    method: "POST",
    body: JSON.stringify(address),
  });
export const deleteAddress = (id: number) =>
  apiRequest<void>(`/api/addresses/${id}`, { method: "DELETE" });
export const checkDelivery = (latitude: number, longitude: number) =>
  apiRequest<DeliveryCheck>(
    `/api/addresses/check?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}`,
  );

export const placeOrder = (addressId: number, paymentMethod: PaymentMethod, couponCode?: string) =>
  apiRequest<Order>("/api/orders", {
    method: "POST",
    body: JSON.stringify({ addressId, paymentMethod, couponCode: couponCode?.trim() || undefined }),
  });
export const getOrders = () => apiRequest<Order[]>("/api/orders");
export const getOrder = (id: number) => apiRequest<Order>(`/api/orders/${id}`);
export const cancelOrder = (id: number) =>
  apiRequest<Order>(`/api/orders/${id}/cancel`, { method: "POST" });
export const reorderOrder = (id: number) =>
  apiRequest<Cart>(`/api/orders/${id}/reorder`, { method: "POST" });

export const getActiveCoupons = () => apiRequest<Coupon[]>("/api/coupons/active").catch(() => []);
export const validateCoupon = (code: string, subtotal: number) =>
  apiRequest<CouponValidation>("/api/coupons/validate", {
    method: "POST",
    body: JSON.stringify({ code, subtotal }),
  });

export const createPayment = (orderId: number) =>
  apiRequest<PaymentSession>(`/api/payments/create/${orderId}`, { method: "POST" });
export const verifyPayment = (orderId: number, result: RazorpayResult) =>
  apiRequest<Order>("/api/payments/verify", {
    method: "POST",
    body: JSON.stringify({
      orderId,
      razorpayOrderId: result.razorpay_order_id,
      razorpayPaymentId: result.razorpay_payment_id,
      razorpaySignature: result.razorpay_signature,
    }),
  });

/** Public delivery rules. Resolves to null when the backend does not expose them. */
export const getStoreInfo = () => apiRequest<StoreInfo>("/api/store").catch(() => null);

export const getPersonalizedRecommendations = (limit = 10) =>
  apiRequest<ProductRecommendation[]>(`/api/recommendations/personalized?limit=${limit}`);

export const getBuyAgain = (limit = 10) =>
  apiRequest<ProductRecommendation[]>(`/api/recommendations/buy-again?limit=${limit}`);

export const getFrequentlyBoughtTogether = (productId: number, limit = 4) =>
  apiRequest<ProductRecommendation[]>(`/api/recommendations/frequently-bought-together?productId=${productId}&limit=${limit}`);

export const getSimilarProducts = (productId: number, limit = 6) =>
  apiRequest<ProductRecommendation[]>(`/api/recommendations/similar/${productId}?limit=${limit}`);

export const trackInteraction = (data: {
  productId?: number;
  interactionType: "VIEW" | "SEARCH" | "ADD_TO_CART" | "PURCHASE";
  searchQuery?: string;
  quantity?: number;
}) =>
  apiRequest<void>("/api/recommendations/track", {
    method: "POST",
    body: JSON.stringify(data),
  }).catch(() => {});

