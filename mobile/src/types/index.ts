export type Role = "CUSTOMER" | "ADMIN";
export type PaymentMethod = "COD" | "ONLINE";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUND_PENDING" | "REFUNDED";
export type OrderStatus = "PLACED" | "ACCEPTED" | "PACKING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
export type DeliveryStatus = "PENDING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";

export interface User {
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  name: string;
  email: string;
  role: Role;
}

export interface Category {
  id: number;
  name: string;
}

export type StockStatus = "HEALTHY" | "LOW_STOCK" | "OUT_OF_STOCK" | "OVERSTOCKED";
export type StockMovementType = "STOCK_IN" | "STOCK_OUT" | "SALE" | "RETURN" | "ADJUSTMENT" | "DAMAGED" | "CANCELLED_ORDER";

export interface Product {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  mrp?: number | null;
  discountPercent?: number;
  stock: number;
  inStock: boolean;
  imageUrl?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  reservedQuantity?: number;
  reorderLevel?: number;
  maxStockLevel?: number;
  unit?: string | null;
  supplierName?: string | null;
  stockStatus?: StockStatus;
  availableQuantity?: number;
  lastRestockedAt?: string | null;
  lastStockMovementAt?: string | null;
}

export interface ProductInput {
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  imageUrl?: string | null;
  categoryId?: number | null;
  reservedQuantity?: number;
  reorderLevel?: number;
  maxStockLevel?: number;
  unit?: string | null;
  supplierName?: string | null;
}

export interface ProductRecommendation {
  productId: number;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  inStock: boolean;
  imageUrl?: string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  unit?: string | null;
  score: number;
  reason: string;
}

export interface InventorySummary {
  totalProducts: number;
  healthyStock: number;
  lowStock: number;
  outOfStock: number;
  overstocked: number;
  totalStockUnits: number;
  totalStockValue: number;
}

export interface ProductInventory {
  productId: number;
  name: string;
  categoryName?: string | null;
  price: number;
  currentStock: number;
  reservedQuantity: number;
  availableQuantity: number;
  reorderLevel: number;
  maxStockLevel: number;
  suggestedReorderQuantity: number;
  unit?: string | null;
  supplierName?: string | null;
  stockStatus: StockStatus;
  averageDailySales: number;
  estimatedDaysUntilStockout: number;
  lastRestockedAt?: string | null;
  lastStockMovementAt?: string | null;
}

export interface StockAdjustmentInput {
  movementType: StockMovementType;
  quantity: number;
  reason?: string;
}

export interface InventorySettingsInput {
  reorderLevel?: number;
  maxStockLevel?: number;
  unit?: string;
  supplierName?: string;
}

export interface InventoryMovement {
  id: number;
  productId: number;
  productName: string;
  movementType: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason?: string | null;
  orderId?: number | null;
  performedBy?: string | null;
  createdAt: string;
}

export interface InventoryAnalytics {
  dailySales: number;
  weeklySales: number;
  monthlySales: number;
  averageDailySales: number;
  fastMovingProducts: ProductInventory[];
  slowMovingProducts: ProductInventory[];
  deadStockProducts: ProductInventory[];
}

export interface PageResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface CartItem {
  itemId: number;
  productId: number;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
  availableStock: number;
}

export interface Cart {
  items: CartItem[];
  total: number;
}

export interface AddressInput {
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  pincode: string;
  latitude: number;
  longitude: number;
}

export interface Address extends AddressInput {
  id: number;
}

export interface DeliveryCheck {
  distanceKm: number;
  deliverable: boolean;
  radiusKm: number;
}

export interface OrderItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discountAmount?: number;
  couponCode?: string | null;
  deliveryFee: number;
  total: number;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryLatitude: number;
  deliveryLongitude: number;
  createdAt: string;
  items: OrderItem[];
}

export interface PaymentSession {
  orderId: number;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  keyId: string;
}

export interface RazorpayResult {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface Delivery {
  orderId: number;
  status: DeliveryStatus;
  deliveryPerson: string;
  notes?: string | null;
  deliveredAt?: string | null;
}

export interface Dashboard {
  todaySales: number;
  todayOrders: number;
  pendingOrders: number;
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
}

export interface StoreInfo {
  deliveryRadiusKm: number;
  minOrderValue: number;
  deliveryFee: number;
  freeDeliveryAbove: number;
}

export interface ApiErrorBody {
  message?: string;
  error?: string;
  fields?: Record<string, string>;
}


export interface Coupon {
  id: number;
  code: string;
  description?: string | null;
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: number;
  minOrderAmount: number;
  maxDiscountAmount?: number | null;
  active: boolean;
}

export interface CouponValidation {
  valid: boolean;
  code: string;
  discountAmount: number;
  message: string;
}
