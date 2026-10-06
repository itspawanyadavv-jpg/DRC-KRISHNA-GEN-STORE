import { describe, expect, it } from "vitest";
import type { Order } from "../types";
import { canAdvanceOrder, canCancelOrder, getNextStatus } from "./orderFlow";

function order(overrides: Partial<Order> = {}): Order {
  return {
    id: 42,
    status: "PLACED",
    paymentMethod: "COD",
    paymentStatus: "PENDING",
    subtotal: 500,
    deliveryFee: 40,
    total: 540,
    customerName: "Test Customer",
    customerPhone: "9999999999",
    deliveryAddress: "Jaipur, Rajasthan",
    deliveryLatitude: 26.9124,
    deliveryLongitude: 75.7873,
    createdAt: "2026-10-02T10:00:00Z",
    items: [],
    ...overrides,
  };
}

describe("order workflow", () => {
  it("moves through the backend-supported sequence one step at a time", () => {
    expect(getNextStatus(order({ status: "PLACED" }))).toBe("ACCEPTED");
    expect(getNextStatus(order({ status: "ACCEPTED" }))).toBe("PACKING");
    expect(getNextStatus(order({ status: "PACKING" }))).toBe("OUT_FOR_DELIVERY");
    expect(getNextStatus(order({ status: "OUT_FOR_DELIVERY" }))).toBe("DELIVERED");
    expect(getNextStatus(order({ status: "DELIVERED" }))).toBeUndefined();
  });

  it("does not advance an unpaid online order", () => {
    expect(canAdvanceOrder(order({ paymentMethod: "ONLINE", paymentStatus: "PENDING" }))).toBe(false);
    expect(canAdvanceOrder(order({ paymentMethod: "ONLINE", paymentStatus: "PAID" }))).toBe(true);
  });

  it("allows cancellation until an order is delivered or already cancelled", () => {
    expect(canCancelOrder(order({ status: "PLACED" }))).toBe(true);
    expect(canCancelOrder(order({ status: "OUT_FOR_DELIVERY" }))).toBe(true);
    expect(canCancelOrder(order({ status: "DELIVERED" }))).toBe(false);
    expect(canCancelOrder(order({ status: "CANCELLED" }))).toBe(false);
  });
});
