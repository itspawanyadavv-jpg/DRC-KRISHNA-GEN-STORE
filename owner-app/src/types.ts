export type Role = "CUSTOMER" | "ADMIN";
export type OrderStatus = "PLACED" | "ACCEPTED" | "PACKING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";
export type PaymentMethod = "COD" | "ONLINE";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUND_PENDING" | "REFUNDED";
export type DeliveryStatus = "PENDING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";

export interface AuthResponse {
  token: string;
  name: string;
  email: string;
  role: Role;
}

export interface Dashboard {
  todaySales: number;
  todayOrders: number;
  pendingOrders: number;
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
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
  mrp?: number | null;
  stock: number;
  imageUrl?: string | null;
  categoryId?: number | null;
  reservedQuantity?: number;
  reorderLevel?: number;
  maxStockLevel?: number;
  unit?: string | null;
  supplierName?: string | null;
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

export interface DailySalesMetric {
  date: string;
  revenue: number;
  orderCount: number;
}

export interface ProductVelocityItem {
  productId: number;
  productName: string;
  unitsSold: number;
  avgDailySales: number;
  currentStock: number;
}

export interface StockoutRiskItem {
  productId: number;
  productName: string;
  currentStock: number;
  avgDailySales: number;
  estimatedDaysRemaining: number;
  suggestedReorder: number;
}

export interface InventoryAnalytics {
  last30DaysRevenue: number;
  last7DaysRevenue: number;
  todayRevenue: number;
  averageDailyStoreRevenue: number;
  salesTrends: DailySalesMetric[];
  fastMovingProducts: ProductVelocityItem[];
  slowMovingProducts: ProductVelocityItem[];
  deadStockProducts: ProductVelocityItem[];
  stockoutRiskProducts: StockoutRiskItem[];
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

export interface Delivery {
  orderId: number;
  status: DeliveryStatus;
  deliveryPerson: string;
  notes?: string | null;
  deliveredAt?: string | null;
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
  validFrom?: string | null;
  validUntil?: string | null;
  usageLimit?: number | null;
  usedCount: number;
  createdAt: string;
}

export interface CouponInput {
  code: string;
  description?: string | null;
  discountType: "PERCENTAGE" | "FLAT";
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  active?: boolean;
  usageLimit?: number | null;
}

export interface CustomerSummary {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  orderCount: number;
  totalSpent: number;
  lastOrderAt?: string | null;
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  averageOrderValue: number;
  dailySales: Array<{ date: string; revenue: number; orders: number }>;
  topProducts: Array<{ productId: number; name: string; unitsSold: number; revenue: number }>;
  statusBreakdown: Record<string, number>;
}
