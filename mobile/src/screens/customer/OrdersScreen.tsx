import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CustomerStackParamList } from "../../navigation/types";
import { orderApi } from "../../api/orderApi";
import { Order } from "../../types";
import { Header } from "../../components/Header";
import { OrderStatusBadge } from "../../components/OrderStatusBadge";
import { PaymentStatusBadge } from "../../components/PaymentStatusBadge";
import { EmptyState } from "../../components/EmptyState";
import { LoadingState } from "../../components/LoadingState";
import { formatCurrency, formatDate } from "../../utils/formatters";

type NavProp = NativeStackNavigationProp<CustomerStackParamList>;

export const OrdersScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadOrders() {
    try {
      const data = await orderApi.getMyOrders();
      setOrders(data || []);
    } catch (e) {
      console.warn("Error loading orders:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <View style={styles.container}>
      <Header
        title="My Orders"
        subtitle="Track orders and review purchase history"
      />

      {loading ? (
        <LoadingState message="Loading your orders..." />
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
              onRefresh={() => {
                setRefreshing(true);
                loadOrders();
              }}
              colors={["#1769E0"]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="📦"
              title="No Orders Yet"
              message="You haven't placed any orders with DRC Krishna Store yet."
              actionLabel="Shop Now"
              onAction={() =>
                navigation.navigate("MainTabs" as any, { screen: "HomeTab" })
              }
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => navigation.navigate("OrderDetails", { orderId: item.id })}
              activeOpacity={0.8}
            >
              <View style={styles.cardHead}>
                <View>
                  <Text style={styles.orderNumber}>Order #{item.id}</Text>
                  <Text style={styles.orderDate}>{formatDate(item.createdAt)}</Text>
                </View>
                <OrderStatusBadge status={item.status} size="small" />
              </View>

              <View style={styles.itemsPreview}>
                <Text style={styles.itemsText} numberOfLines={2}>
                  {item.items
                    .map((i) => `${i.quantity}x ${i.name}`)
                    .join(", ")}
                </Text>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentMethodLabel}>
                    {item.paymentMethod === "COD" ? "💵 Cash" : "💳 Online"}
                  </Text>
                  <PaymentStatusBadge status={item.paymentStatus} />
                </View>

                <View style={styles.totalBlock}>
                  <Text style={styles.totalLabel}>Total</Text>
                  <Text style={styles.totalValue}>{formatCurrency(item.total)}</Text>
                </View>
              </View>

              <View style={styles.viewDetailsRow}>
                <Text style={styles.viewDetailsText}>View Tracking & Details →</Text>
              </View>
            </TouchableOpacity>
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
  list: {
    padding: 16,
  },
  card: {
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
  cardHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  orderNumber: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  orderDate: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  itemsPreview: {
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  itemsText: {
    fontSize: 13,
    color: "#334155",
    lineHeight: 18,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 4,
  },
  paymentInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  paymentMethodLabel: {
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
  totalValue: {
    fontSize: 17,
    fontWeight: "900",
    color: "#0F1F35",
  },
  viewDetailsRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: "#F1F5F9",
    alignItems: "flex-end",
  },
  viewDetailsText: {
    color: "#1769E0",
    fontSize: 13,
    fontWeight: "700",
  },
});
