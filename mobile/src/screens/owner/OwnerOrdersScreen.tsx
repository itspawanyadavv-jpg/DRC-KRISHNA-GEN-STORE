import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { OwnerStackParamList } from "../../navigation/types";
import { adminApi } from "../../api/adminApi";
import { Order, OrderStatus } from "../../types";
import { Header } from "../../components/Header";
import { OrderStatusBadge } from "../../components/OrderStatusBadge";
import { PaymentStatusBadge } from "../../components/PaymentStatusBadge";
import { LoadingState } from "../../components/LoadingState";
import { EmptyState } from "../../components/EmptyState";
import { formatCurrency, formatDate } from "../../utils/formatters";

type NavProp = NativeStackNavigationProp<OwnerStackParamList>;

const FILTER_TABS: { label: string; status?: OrderStatus }[] = [
  { label: "All Orders", status: undefined },
  { label: "New (Placed)", status: "PLACED" },
  { label: "Accepted", status: "ACCEPTED" },
  { label: "Packing", status: "PACKING" },
  { label: "On the Way", status: "OUT_FOR_DELIVERY" },
  { label: "Delivered", status: "DELIVERED" },
  { label: "Cancelled", status: "CANCELLED" },
];

export const OwnerOrdersScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();

  const [selectedFilter, setSelectedFilter] = useState<OrderStatus | undefined>(undefined);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      const data = await adminApi.getAllOrders(selectedFilter);
      setOrders(data || []);
    } catch (e: any) {
      console.warn("Failed to load admin orders:", e);
      Alert.alert("Error", e.message || "Failed to load orders.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  const handleUpdateStatus = async (orderId: number, nextStatus: OrderStatus) => {
    try {
      setUpdatingId(orderId);
      await adminApi.updateOrderStatus(orderId, nextStatus);
      await loadOrders();
    } catch (e: any) {
      Alert.alert("Status Transition Error", e.message || "Cannot change status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMarkCodPaid = async (orderId: number) => {
    try {
      setUpdatingId(orderId);
      await adminApi.markCodPaid(orderId);
      await loadOrders();
      Alert.alert("Payment Recorded", `Order #${orderId} marked as Cash Collected / PAID.`);
    } catch (e: any) {
      Alert.alert("Payment Update Failed", e.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const renderQuickActionButtons = (order: Order) => {
    const isBusy = updatingId === order.id;

    switch (order.status) {
      case "PLACED":
        return (
          <View style={styles.actionBtnRow}>
            <TouchableOpacity
              style={[styles.btnAction, styles.btnAccept]}
              onPress={() => handleUpdateStatus(order.id, "ACCEPTED")}
              disabled={isBusy}
            >
              <Text style={styles.btnActionText}>✓ Accept Order</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btnAction, styles.btnCancel]}
              onPress={() => handleUpdateStatus(order.id, "CANCELLED")}
              disabled={isBusy}
            >
              <Text style={styles.btnCancelText}>✕ Reject</Text>
            </TouchableOpacity>
          </View>
        );

      case "ACCEPTED":
        return (
          <TouchableOpacity
            style={[styles.btnAction, styles.btnPacking]}
            onPress={() => handleUpdateStatus(order.id, "PACKING")}
            disabled={isBusy}
          >
            <Text style={styles.btnActionText}>📦 Start Packing Grocery</Text>
          </TouchableOpacity>
        );

      case "PACKING":
        return (
          <TouchableOpacity
            style={[styles.btnAction, styles.btnDispatch]}
            onPress={() => handleUpdateStatus(order.id, "OUT_FOR_DELIVERY")}
            disabled={isBusy}
          >
            <Text style={styles.btnActionText}>🚚 Hand Over / Out for Delivery</Text>
          </TouchableOpacity>
        );

      case "OUT_FOR_DELIVERY":
        return (
          <View style={styles.actionBtnRow}>
            <TouchableOpacity
              style={[styles.btnAction, styles.btnDelivered]}
              onPress={() => handleUpdateStatus(order.id, "DELIVERED")}
              disabled={isBusy}
            >
              <Text style={styles.btnActionText}>🎉 Mark Delivered</Text>
            </TouchableOpacity>

            {order.paymentMethod === "COD" && order.paymentStatus === "PENDING" && (
              <TouchableOpacity
                style={[styles.btnAction, styles.btnCollectCash]}
                onPress={() => handleMarkCodPaid(order.id)}
                disabled={isBusy}
              >
                <Text style={styles.btnActionText}>💵 Collect Cash</Text>
              </TouchableOpacity>
            )}
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Store Orders"
        subtitle="Live orders from Web & Mobile"
        rightAction={{
          icon: "🔄",
          onPress: onRefresh,
        }}
      />

      {/* Filter Tabs */}
      <View style={styles.tabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsScroll}
        >
          {FILTER_TABS.map((tab) => {
            const isSelected = selectedFilter === tab.status;

            return (
              <TouchableOpacity
                key={tab.label}
                style={[styles.tab, isSelected && styles.tabActive]}
                onPress={() => setSelectedFilter(tab.status)}
                activeOpacity={0.7}
              >
                <Text style={[styles.tabText, isSelected && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <LoadingState message="Loading store orders..." />
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 40 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#1769E0"]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="📭"
              title="No Orders In This Status"
              message="There are currently no customer orders matching the selected filter."
            />
          }
          renderItem={({ item }) => (
            <View style={styles.orderCard}>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate("OwnerOrderDetails", { orderId: item.id })
                }
                activeOpacity={0.8}
              >
                <View style={styles.cardTop}>
                  <View>
                    <Text style={styles.orderId}>
                      #{item.id} • {item.customerName}
                    </Text>
                    <Text style={styles.orderTime}>{formatDate(item.createdAt)}</Text>
                  </View>
                  <OrderStatusBadge status={item.status} size="small" />
                </View>

                <View style={styles.customerRow}>
                  <Text style={styles.phoneText}>📞 {item.customerPhone}</Text>
                  <Text style={styles.addressText} numberOfLines={1}>
                    📍 {item.deliveryAddress}
                  </Text>
                </View>

                <View style={styles.itemsSummaryBox}>
                  {item.items.map((it, idx) => (
                    <Text key={idx} style={styles.itemLine}>
                      • {it.quantity}x {it.name} ({formatCurrency(it.lineTotal)})
                    </Text>
                  ))}
                </View>

                <View style={styles.financialRow}>
                  <View style={styles.paymentMethodBox}>
                    <Text style={styles.paymentMethod}>
                      {item.paymentMethod === "COD" ? "💵 COD" : "💳 Online"}
                    </Text>
                    <PaymentStatusBadge status={item.paymentStatus} />
                  </View>

                  <View style={styles.totalBlock}>
                    <Text style={styles.totalLabel}>Total</Text>
                    <Text style={styles.totalAmount}>
                      {formatCurrency(item.total)}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>

              {/* Status Action Buttons */}
              <View style={styles.quickActionsContainer}>
                {renderQuickActionButtons(item)}
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  tabsWrapper: {
    paddingVertical: 10,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderColor: "#E2E8F0",
  },
  tabsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  tab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  tabActive: {
    backgroundColor: "#0F1F35",
    borderColor: "#0F1F35",
  },
  tabText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748B",
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  list: {
    padding: 16,
  },
  orderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  orderId: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  orderTime: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  customerRow: {
    backgroundColor: "#F8FAFC",
    padding: 8,
    borderRadius: 10,
    marginBottom: 10,
  },
  phoneText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1E293B",
  },
  addressText: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  itemsSummaryBox: {
    marginBottom: 10,
  },
  itemLine: {
    fontSize: 13,
    color: "#334155",
    lineHeight: 18,
  },
  financialRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: "#F1F5F9",
  },
  paymentMethodBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  paymentMethod: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },
  totalBlock: {
    alignItems: "flex-end",
  },
  totalLabel: {
    fontSize: 11,
    color: "#64748B",
  },
  totalAmount: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0F1F35",
  },
  quickActionsContainer: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: "#F1F5F9",
  },
  actionBtnRow: {
    flexDirection: "row",
    gap: 10,
  },
  btnAction: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  btnAccept: {
    backgroundColor: "#16A34A",
  },
  btnCancel: {
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
  },
  btnPacking: {
    backgroundColor: "#D97706",
  },
  btnDispatch: {
    backgroundColor: "#7C3AED",
  },
  btnDelivered: {
    backgroundColor: "#16A34A",
  },
  btnCollectCash: {
    backgroundColor: "#1769E0",
  },
  btnActionText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "800",
  },
  btnCancelText: {
    color: "#DC2626",
    fontSize: 13,
    fontWeight: "800",
  },
});
