import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  RefreshControl,
  Linking,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { OwnerStackParamList } from "../../navigation/types";
import { adminApi } from "../../api/adminApi";
import { Delivery, Order, OrderStatus } from "../../types";
import { Header } from "../../components/Header";
import { OrderStatusBadge } from "../../components/OrderStatusBadge";
import { PaymentStatusBadge } from "../../components/PaymentStatusBadge";
import { Button } from "../../components/Button";
import { LoadingState } from "../../components/LoadingState";
import { ConfirmModal } from "../../components/ConfirmModal";
import { formatCurrency, formatDate } from "../../utils/formatters";

type Props = NativeStackScreenProps<OwnerStackParamList, "OwnerOrderDetails">;

export const OwnerOrderDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;

  const [order, setOrder] = useState<Order | null>(null);
  const [delivery, setDelivery] = useState<Delivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [cancelModal, setCancelModal] = useState(false);

  async function loadData() {
    try {
      const [ord, del] = await Promise.all([
        adminApi.getAdminOrder(orderId),
        adminApi.getDelivery(orderId).catch(() => null),
      ]);
      setOrder(ord);
      setDelivery(del);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to load order details.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [orderId]);

  const handleUpdateStatus = async (newStatus: OrderStatus) => {
    try {
      setUpdating(true);
      const updated = await adminApi.updateOrderStatus(orderId, newStatus);
      setOrder(updated);
      await loadData();
      Alert.alert("Status Updated", `Order #${orderId} is now ${newStatus.replace(/_/g, " ")}.`);
    } catch (e: any) {
      Alert.alert("Status Error", e.message || "Could not update status.");
    } finally {
      setUpdating(false);
    }
  };

  const handleMarkCodPaid = async () => {
    try {
      setUpdating(true);
      const updated = await adminApi.markCodPaid(orderId);
      setOrder(updated);
      Alert.alert("Cash Collected", `Order #${orderId} marked as PAID.`);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setUpdating(false);
    }
  };

  const handleMarkRefunded = async () => {
    try {
      setUpdating(true);
      const updated = await adminApi.markRefunded(orderId);
      setOrder(updated);
      Alert.alert("Refund Confirmed", `Order #${orderId} marked as REFUNDED.`);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setUpdating(false);
    }
  };

  const callCustomer = () => {
    if (order?.customerPhone) {
      Linking.openURL(`tel:${order.customerPhone}`);
    }
  };

  if (loading || !order) {
    return (
      <View style={styles.container}>
        <Header
          title={`Order #${orderId}`}
          leftAction={{ icon: "←", onPress: () => navigation.goBack() }}
        />
        <LoadingState message="Loading order details..." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title={`Order #${order.id}`}
        subtitle={formatDate(order.createdAt)}
        leftAction={{ icon: "←", onPress: () => navigation.goBack() }}
        rightAction={{
          icon: "🔄",
          onPress: () => {
            setRefreshing(true);
            loadData();
          },
        }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 60 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            colors={["#1769E0"]}
          />
        }
      >
        {/* Status Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Order Status</Text>
            <OrderStatusBadge status={order.status} />
          </View>

          {/* Operational Status Action Buttons */}
          <View style={styles.statusButtonsContainer}>
            {order.status === "PLACED" && (
              <Button
                title="✓ Accept Order"
                onPress={() => handleUpdateStatus("ACCEPTED")}
                isLoading={updating}
                size="large"
                style={styles.actionBtn}
              />
            )}

            {order.status === "ACCEPTED" && (
              <Button
                title="📦 Start Packing"
                onPress={() => handleUpdateStatus("PACKING")}
                isLoading={updating}
                size="large"
                style={styles.actionBtn}
              />
            )}

            {order.status === "PACKING" && (
              <Button
                title="🚚 Hand Over / Out for Delivery"
                onPress={() => handleUpdateStatus("OUT_FOR_DELIVERY")}
                isLoading={updating}
                size="large"
                style={styles.actionBtn}
              />
            )}

            {order.status === "OUT_FOR_DELIVERY" && (
              <Button
                title="🎉 Confirm Order Delivered"
                onPress={() => handleUpdateStatus("DELIVERED")}
                isLoading={updating}
                size="large"
                style={styles.actionBtn}
              />
            )}

            {order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
              <Button
                title="✕ Cancel / Reject Order"
                variant="danger"
                onPress={() => setCancelModal(true)}
                isLoading={updating}
                size="medium"
                style={styles.cancelBtn}
              />
            )}
          </View>
        </View>

        {/* Customer & Delivery Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>👤 Customer & Delivery</Text>
            <TouchableOpacity style={styles.callBtn} onPress={callCustomer}>
              <Text style={styles.callBtnText}>📞 Call Customer</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.label}>Name:</Text>
            <Text style={styles.value}>{order.customerName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Phone:</Text>
            <Text style={styles.value}>{order.customerPhone}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Address:</Text>
            <Text style={styles.value}>{order.deliveryAddress}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Coordinates:</Text>
            <Text style={styles.value}>
              {order.deliveryLatitude.toFixed(4)}, {order.deliveryLongitude.toFixed(4)}
            </Text>
          </View>

          {delivery && (
            <View style={styles.deliverySubCard}>
              <Text style={styles.deliverySubTitle}>
                Delivery Record: {delivery.status}
              </Text>
              <Text style={styles.deliverySubText}>
                Handled by: {delivery.deliveryPerson}
              </Text>
              {delivery.deliveredAt && (
                <Text style={styles.deliverySubText}>
                  Delivered at: {formatDate(delivery.deliveredAt)}
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Payment Management Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>💳 Payment Management</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Method:</Text>
            <Text style={styles.value}>
              {order.paymentMethod === "COD" ? "Cash on Delivery (COD)" : "Online Payment (Razorpay)"}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Status:</Text>
            <PaymentStatusBadge status={order.paymentStatus} />
          </View>

          {/* Action to Mark COD Paid */}
          {order.paymentMethod === "COD" && order.paymentStatus === "PENDING" && (
            <Button
              title="💵 Mark Cash Collected (PAID)"
              onPress={handleMarkCodPaid}
              isLoading={updating}
              variant="secondary"
              size="medium"
              style={styles.paymentActionBtn}
            />
          )}

          {/* Action to Mark Online Refunded */}
          {order.paymentStatus === "REFUND_PENDING" && (
            <Button
              title="↩️ Mark Refunded to Customer"
              onPress={handleMarkRefunded}
              isLoading={updating}
              variant="secondary"
              size="medium"
              style={styles.paymentActionBtn}
            />
          )}
        </View>

        {/* Items Breakdown */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📦 Order Items ({order.items.length})</Text>
          {order.items.map((it, idx) => (
            <View key={idx} style={styles.itemRow}>
              <View style={styles.qtyBox}>
                <Text style={styles.qtyText}>{it.quantity}x</Text>
              </View>
              <View style={styles.itemDetails}>
                <Text style={styles.itemName}>{it.name}</Text>
                <Text style={styles.itemPriceRate}>{formatCurrency(it.price)} each</Text>
              </View>
              <Text style={styles.itemTotal}>{formatCurrency(it.lineTotal)}</Text>
            </View>
          ))}

          <View style={styles.divider} />

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Subtotal</Text>
            <Text style={styles.billValue}>{formatCurrency(order.subtotal)}</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Delivery Fee</Text>
            <Text style={styles.billValue}>
              {order.deliveryFee === 0 ? "FREE" : formatCurrency(order.deliveryFee)}
            </Text>
          </View>
          <View style={[styles.billRow, styles.totalRow]}>
            <Text style={styles.totalHeading}>Order Total</Text>
            <Text style={styles.totalNumber}>{formatCurrency(order.total)}</Text>
          </View>
        </View>
      </ScrollView>

      <ConfirmModal
        visible={cancelModal}
        title="Cancel Order?"
        message={`Are you sure you want to cancel Order #${order.id}? Products will be restored to inventory.`}
        confirmLabel="Cancel Order"
        isDestructive
        isLoading={updating}
        onConfirm={() => {
          setCancelModal(false);
          handleUpdateStatus("CANCELLED");
        }}
        onCancel={() => setCancelModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  scroll: {
    padding: 16,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  callBtn: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  callBtnText: {
    color: "#1769E0",
    fontSize: 12,
    fontWeight: "700",
  },
  statusButtonsContainer: {
    marginTop: 8,
    gap: 10,
  },
  actionBtn: {
    marginTop: 4,
  },
  cancelBtn: {
    marginTop: 6,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  label: {
    width: 100,
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
  },
  value: {
    flex: 1,
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "700",
  },
  deliverySubCard: {
    backgroundColor: "#F8FAFC",
    padding: 12,
    borderRadius: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  deliverySubTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1769E0",
  },
  deliverySubText: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  paymentActionBtn: {
    marginTop: 12,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  qtyBox: {
    backgroundColor: "#EFF6FF",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 10,
  },
  qtyText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#1769E0",
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  itemPriceRate: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  itemTotal: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F1F35",
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 12,
  },
  billRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  billLabel: {
    fontSize: 13,
    color: "#64748B",
  },
  billValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  totalRow: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: "#F1F5F9",
  },
  totalHeading: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  totalNumber: {
    fontSize: 20,
    fontWeight: "900",
    color: "#0F1F35",
  },
});
