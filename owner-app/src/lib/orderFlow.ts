import type { Order, OrderStatus } from "../types";

const nextStatus: Partial<Record<OrderStatus, OrderStatus>> = {
  PLACED: "ACCEPTED",
  ACCEPTED: "PACKING",
  PACKING: "OUT_FOR_DELIVERY",
  OUT_FOR_DELIVERY: "DELIVERED",
};

export function getNextStatus(order: Order): OrderStatus | undefined {
  return nextStatus[order.status];
}

export function canAdvanceOrder(order: Order): boolean {
  if (!getNextStatus(order)) return false;
  return !(
    order.status === "PLACED" &&
    order.paymentMethod === "ONLINE" &&
    order.paymentStatus !== "PAID"
  );
}

export function canCancelOrder(order: Order): boolean {
  return order.status !== "DELIVERED" && order.status !== "CANCELLED";
}
