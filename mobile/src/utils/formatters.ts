import { OrderStatus, PaymentStatus } from "../types";

export function formatCurrency(amount: number | string | undefined | null): string {
  const num = typeof amount === "string" ? parseFloat(amount) : Number(amount || 0);
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(dateString: string | undefined | null): string {
  if (!dateString) return "";
  try {
    const d = new Date(dateString);
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateString;
  }
}

export function getOrderStatusConfig(status: OrderStatus): { label: string; color: string; bg: string } {
  switch (status) {
    case "PLACED":
      return { label: "Order Placed", color: "#2563EB", bg: "#EFF6FF" };
    case "ACCEPTED":
      return { label: "Confirmed", color: "#0D9488", bg: "#F0FDFA" };
    case "PACKING":
      return { label: "Packing / Preparing", color: "#D97706", bg: "#FFFBEB" };
    case "OUT_FOR_DELIVERY":
      return { label: "Out for Delivery", color: "#7C3AED", bg: "#F5F3FF" };
    case "DELIVERED":
      return { label: "Delivered", color: "#16A34A", bg: "#F0FDF4" };
    case "CANCELLED":
      return { label: "Cancelled", color: "#DC2626", bg: "#FEF2F2" };
    default:
      return { label: status, color: "#4B5563", bg: "#F3F4F6" };
  }
}

export function getPaymentStatusConfig(status: PaymentStatus): { label: string; color: string; bg: string } {
  switch (status) {
    case "PAID":
      return { label: "Paid", color: "#16A34A", bg: "#F0FDF4" };
    case "PENDING":
      return { label: "Pending", color: "#D97706", bg: "#FFFBEB" };
    case "FAILED":
      return { label: "Failed", color: "#DC2626", bg: "#FEF2F2" };
    case "REFUND_PENDING":
      return { label: "Refund Pending", color: "#EA580C", bg: "#FFF7ED" };
    case "REFUNDED":
      return { label: "Refunded", color: "#6B7280", bg: "#F3F4F6" };
    default:
      return { label: status, color: "#4B5563", bg: "#F3F4F6" };
  }
}
