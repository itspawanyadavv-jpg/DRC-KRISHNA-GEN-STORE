import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  RefreshControl,
  TouchableOpacity,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CustomerStackParamList } from "../../navigation/types";
import { orderApi } from "../../api/orderApi";
import { useCart } from "../../context/CartContext";
import { Order } from "../../types";
import { Header } from "../../components/Header";
import { OrderStatusBadge } from "../../components/OrderStatusBadge";
import { PaymentStatusBadge } from "../../components/PaymentStatusBadge";
import { OrderTrackingTracker } from "../../components/OrderTrackingTracker";
import { Button } from "../../components/Button";
import { LoadingState } from "../../components/LoadingState";
import { ConfirmModal } from "../../components/ConfirmModal";
import { formatCurrency, formatDate } from "../../utils/formatters";

type Props = NativeStackScreenProps<CustomerStackParamList, "OrderDetails">;

export const OrderDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { orderId } = route.params;
  const { refreshCart } = useCart();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [confirmCancelModal, setConfirmCancelModal] = useState(false);

  async function loadOrder() {
    try {
      const data = await orderApi.getMyOrder(orderId);
      setOrder(data);
    } catch (e: any) {
      Alert.alert("Order Error", e.message || "Could not retrieve order details.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadOrder();
  }, [orderId]);

  const handleCancelOrder = async () => {
    try {
      setCancelling(true);
      const updated = await orderApi.cancelMyOrder(orderId);
      setOrder(updated);
      setConfirmCancelModal(false);
      Alert.alert("Order Cancelled", "Your order has been cancelled.");
    } catch (e: any) {
      Alert.alert("Cancellation Failed", e.message || "This order cannot be cancelled.");
    } finally {
      setCancelling(false);
    }
  };

  const handleReorder = async () => {
    try {
      setReordering(true);
      await orderApi.reorder(orderId);
      await refreshCart();
      navigation.navigate("CustomerTabs" as any, { screen: "Cart" });
    } catch (e: any) {
      Alert.alert("Reorder Unavailable", e.message || "Could not reorder items.");
    } finally {
      setReordering(false);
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

  const canCancel = order.status === "PLACED";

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
            loadOrder();
          },
        }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 40 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadOrder();
            }}
            colors={["#1769E0"]}
          />
        }
      >
        {/* Status Card */}
        <View style={styles.card}>
          <View style={styles.statusRow}>
            <View>
              <Text style={styles.statusHeading}>Current Status</Text>
              <Text style={styles.statusNote}>
                {order.status === "DELIVERED"
                  ? "Delivered successfully"
                  : "Live order tracking with store"}
              </Text>
            </View>
            <OrderStatusBadge status={order.status} />
          </View>

          {/* Step Tracker */}
          <OrderTrackingTracker status={order.status} />
        </View>

        {/* Delivery Details Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📍 Delivery Information</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Recipient:</Text>
            <Text style={styles.infoValue}>{order.customerName}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Contact:</Text>
            <Text style={styles.infoValue}>{order.customerPhone}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Address:</Text>
            <Text style={styles.infoValue}>{order.deliveryAddress}</Text>
          </View>
        </View>

        {/* Ordered Items */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🛒 Items in Order</Text>
          {order.items.map((item, idx) => (
            <View key={idx} style={styles.itemRow}>
              <View style={styles.itemQtyBadge}>
                <Text style={styles.itemQtyText}>{item.quantity}x</Text>
              </View>
              <View style={styles.itemDetails}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemUnitRate}>{formatCurrency(item.price)} each</Text>
              </View>
              <Text style={styles.itemTotal}>{formatCurrency(item.lineTotal)}</Text>
            </View>
          ))}

          <View style={styles.divider} />

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Subtotal</Text>
            <Text style={styles.billValue}>{formatCurrency(order.subtotal)}</Text>
          </View>
          {order.discountAmount && order.discountAmount > 0 ? (
            <View style={styles.billRow}>
              <Text style={[styles.billLabel, { color: "#0D9488", fontWeight: "700" }]}>
                Discount{order.couponCode ? ` (${order.couponCode})` : ""}
              </Text>
              <Text style={[styles.billValue, { color: "#0D9488", fontWeight: "700" }]}>
                -{formatCurrency(order.discountAmount)}
              </Text>
            </View>
          ) : null}
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Delivery Fee</Text>
            <Text style={styles.billValue}>
              {order.deliveryFee === 0 ? "FREE" : formatCurrency(order.deliveryFee)}
            </Text>
          </View>
          <View style={[styles.billRow, styles.grandRow]}>
            <Text style={styles.grandLabel}>Total Paid / Payable</Text>
            <Text style={styles.grandValue}>{formatCurrency(order.total)}</Text>
          </View>
        </View>

        {/* Payment Details */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>💳 Payment Status</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Payment Mode:</Text>
            <Text style={styles.infoValue}>
              {order.paymentMethod === "COD" ? "Cash on Delivery" : "Online Payment"}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Status:</Text>
            <PaymentStatusBadge status={order.paymentStatus} />
          </View>
        </View>

        {/* Reorder Action */}
        <Button
          title={reordering ? "Adding Items..." : "🔄 Reorder Items"}
          variant="primary"
          size="large"
          isLoading={reordering}
          onPress={handleReorder}
          style={{ marginTop: 12 }}
        />

        {/* Cancel Order Action */}
        {canCancel && (
          <Button
            title="Cancel Order"
            variant="danger"
            size="large"
            onPress={() => setConfirmCancelModal(true)}
            style={styles.cancelBtn}
          />
        )}
      </ScrollView>

      <ConfirmModal
        visible={confirmCancelModal}
        title="Cancel This Order?"
        message="Are you sure you want to cancel this order? This cannot be undone."
        confirmLabel="Yes, Cancel Order"
        isDestructive
        isLoading={cancelling}
        onConfirm={handleCancelOrder}
        onCancel={() => setConfirmCancelModal(false)}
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
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 12,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  statusHeading: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },
  statusNote: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  infoLabel: {
    width: 100,
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
  },
  infoValue: {
    flex: 1,
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "700",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
  },
  itemQtyBadge: {
    backgroundColor: "#EFF6FF",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 10,
  },
  itemQtyText: {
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
  itemUnitRate: {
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
  grandRow: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: "#F1F5F9",
  },
  grandLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  grandValue: {
    fontSize: 20,
    fontWeight: "900",
    color: "#0F1F35",
  },
  cancelBtn: {
    marginTop: 6,
    marginBottom: 20,
  },
});
