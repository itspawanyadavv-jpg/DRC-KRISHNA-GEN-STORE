import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { OrderStatus } from "../types";

interface OrderTrackingTrackerProps {
  status: OrderStatus;
}

const STEPS: { status: OrderStatus; label: string; desc: string }[] = [
  { status: "PLACED", label: "Order Placed", desc: "We have received your order" },
  { status: "ACCEPTED", label: "Confirmed", desc: "Store accepted your order" },
  { status: "PACKING", label: "Preparing", desc: "Items are being packed" },
  { status: "OUT_FOR_DELIVERY", label: "Out for Delivery", desc: "On the way to your address" },
  { status: "DELIVERED", label: "Delivered", desc: "Enjoy your groceries!" },
];

export const OrderTrackingTracker: React.FC<OrderTrackingTrackerProps> = ({ status }) => {
  if (status === "CANCELLED") {
    return (
      <View style={styles.cancelledBox}>
        <Text style={styles.cancelledTitle}>❌ Order Cancelled</Text>
        <Text style={styles.cancelledSubtitle}>
          This order has been cancelled and will not be delivered.
        </Text>
      </View>
    );
  }

  const currentIndex = STEPS.findIndex((s) => s.status === status);
  const activeIndex = currentIndex >= 0 ? currentIndex : 0;

  return (
    <View style={styles.container}>
      {STEPS.map((step, index) => {
        const isCompleted = index <= activeIndex;
        const isCurrent = index === activeIndex;
        const isLast = index === STEPS.length - 1;

        return (
          <View key={step.status} style={styles.stepRow}>
            {/* Indicator Column */}
            <View style={styles.indicatorCol}>
              <View
                style={[
                  styles.dot,
                  isCompleted && styles.dotCompleted,
                  isCurrent && styles.dotCurrent,
                ]}
              >
                {isCompleted && !isCurrent ? (
                  <Text style={styles.checkIcon}>✓</Text>
                ) : isCurrent ? (
                  <View style={styles.innerDot} />
                ) : (
                  <View style={styles.emptyDot} />
                )}
              </View>
              {!isLast && (
                <View
                  style={[
                    styles.connector,
                    index < activeIndex && styles.connectorCompleted,
                  ]}
                />
              )}
            </View>

            {/* Content Column */}
            <View style={styles.contentCol}>
              <Text
                style={[
                  styles.label,
                  isCompleted && styles.labelActive,
                  isCurrent && styles.labelCurrent,
                ]}
              >
                {step.label}
              </Text>
              <Text style={styles.desc}>{step.desc}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  stepRow: {
    flexDirection: "row",
    minHeight: 52,
  },
  indicatorCol: {
    alignItems: "center",
    width: 32,
    marginRight: 12,
  },
  dot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    borderWidth: 2,
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  dotCompleted: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  dotCurrent: {
    backgroundColor: "#1769E0",
    borderColor: "#1769E0",
    transform: [{ scale: 1.1 }],
  },
  innerDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
  },
  emptyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#CBD5E1",
  },
  checkIcon: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  connector: {
    width: 2,
    flex: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 4,
  },
  connectorCompleted: {
    backgroundColor: "#16A34A",
  },
  contentCol: {
    flex: 1,
    paddingBottom: 16,
  },
  label: {
    fontSize: 15,
    fontWeight: "600",
    color: "#94A3B8",
  },
  labelActive: {
    color: "#0F172A",
  },
  labelCurrent: {
    color: "#1769E0",
    fontWeight: "800",
  },
  desc: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  cancelledBox: {
    backgroundColor: "#FEF2F2",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#FCA5A5",
    marginVertical: 12,
  },
  cancelledTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#DC2626",
    marginBottom: 4,
  },
  cancelledSubtitle: {
    fontSize: 13,
    color: "#7F1D1D",
  },
});
