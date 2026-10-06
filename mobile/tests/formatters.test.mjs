import test from "node:test";
import assert from "node:assert";

// Currency formatter logic test
function formatCurrency(amount) {
  const num = typeof amount === "string" ? parseFloat(amount) : Number(amount || 0);
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

// Order status config logic test
function getOrderStatusConfig(status) {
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

test("formatCurrency formats integer amounts correctly", () => {
  assert.strictEqual(formatCurrency(150), "₹150");
  assert.strictEqual(formatCurrency(0), "₹0");
});

test("formatCurrency handles string numbers", () => {
  assert.strictEqual(formatCurrency("499.50"), "₹499.5");
});

test("getOrderStatusConfig returns proper labels and colors", () => {
  assert.strictEqual(getOrderStatusConfig("PLACED").label, "Order Placed");
  assert.strictEqual(getOrderStatusConfig("DELIVERED").label, "Delivered");
  assert.strictEqual(getOrderStatusConfig("CANCELLED").color, "#DC2626");
});
