import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { OwnerStackParamList } from "../../navigation/types";
import { adminApi } from "../../api/adminApi";
import { inventoryApi } from "../../api/inventoryApi";
import { Dashboard, Order, ProductInventory, InventorySummary } from "../../types";
import { useAuth } from "../../context/AuthContext";
import { Header } from "../../components/Header";
import { OrderStatusBadge } from "../../components/OrderStatusBadge";
import { LoadingState } from "../../components/LoadingState";
import { formatCurrency, formatDate } from "../../utils/formatters";

type NavProp = NativeStackNavigationProp<OwnerStackParamList>;

export const DashboardScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();
  const { user, logout } = useAuth();

  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [lowStockProducts, setLowStockProducts] = useState<ProductInventory[]>([]);
  const [inventorySummary, setInventorySummary] = useState<InventorySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboardData = useCallback(async () => {
    try {
      const [dash, orders, lowStock, summary] = await Promise.all([
        adminApi.getDashboard(),
        adminApi.getAllOrders(),
        inventoryApi.getLowStockProducts().catch(() => []),
        inventoryApi.getInventorySummary().catch(() => null),
      ]);
      setDashboard(dash);
      setRecentOrders(orders?.slice(0, 5) || []);
      setLowStockProducts(lowStock || []);
      setInventorySummary(summary);
    } catch (e: any) {
      console.warn("Failed to load owner dashboard:", e);
      Alert.alert("Dashboard Error", e.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  return (
    <View style={styles.container}>
      <Header
        title="Owner Portal"
        subtitle={`Logged in as ${user?.name || "Administrator"}`}
        rightAction={{
          icon: "🔄",
          onPress: onRefresh,
        }}
      />

      {loading ? (
        <LoadingState message="Loading store dashboard..." />
      ) : (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: insets.bottom + 40 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#1769E0"]}
            />
          }
        >
          {/* Store Operational Status */}
          <View style={styles.statusBanner}>
            <View style={styles.statusDot} />
            <Text style={styles.statusBannerText}>
              Store is LIVE • Orders & Inventory Synced with Web
            </Text>
          </View>

          {/* Smart Inventory Insights Banner */}
          {lowStockProducts.length > 0 && (
            <View style={styles.insightBanner}>
              <View style={styles.insightHeader}>
                <Text style={styles.insightEmoji}>⚠️</Text>
                <Text style={styles.insightTitle}>Smart Inventory Alert</Text>
              </View>
              <Text style={styles.insightText}>
                {lowStockProducts[0].name} (Stock: {lowStockProducts[0].currentStock} {lowStockProducts[0].unit || "units"})
                {lowStockProducts[0].estimatedDaysUntilStockout > 0
                  ? ` may run out in ~${lowStockProducts[0].estimatedDaysUntilStockout} days.`
                  : " is critically low or depleted."}
                {" "}Suggested reorder: {lowStockProducts[0].suggestedReorderQuantity} {lowStockProducts[0].unit || "units"}.
              </Text>
              <TouchableOpacity
                style={styles.insightBtn}
                onPress={() => navigation.navigate("OwnerTabs" as any, { screen: "ProductsTab" })}
                activeOpacity={0.8}
              >
                <Text style={styles.insightBtnText}>
                  Restock Products ({lowStockProducts.length} low stock)
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Metrics Grid */}
          <Text style={styles.sectionTitle}>Today's Operational Metrics</Text>
          <View style={styles.metricsGrid}>
            <View style={[styles.metricCard, styles.cardSales]}>
              <Text style={styles.metricIcon}>💰</Text>
              <Text style={styles.metricValue}>
                {formatCurrency(dashboard?.todaySales || 0)}
              </Text>
              <Text style={styles.metricLabel}>Today's Sales</Text>
            </View>

            <View style={[styles.metricCard, styles.cardPending]}>
              <Text style={styles.metricIcon}>⏳</Text>
              <Text style={styles.metricValue}>{dashboard?.pendingOrders ?? 0}</Text>
              <Text style={styles.metricLabel}>Pending Action</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>📦</Text>
              <Text style={styles.metricValue}>{dashboard?.todayOrders ?? 0}</Text>
              <Text style={styles.metricLabel}>Orders Today</Text>
            </View>

            <View style={styles.metricCard}>
              <Text style={styles.metricIcon}>🛒</Text>
              <Text style={styles.metricValue}>{dashboard?.totalProducts ?? 0}</Text>
              <Text style={styles.metricLabel}>Active Products</Text>
            </View>

            <View style={[styles.metricCard, styles.cardWarning]}>
              <Text style={styles.metricIcon}>⚠️</Text>
              <Text style={styles.metricValue}>
                {inventorySummary ? inventorySummary.lowStock : (dashboard?.lowStockProducts ?? 0)}
              </Text>
              <Text style={styles.metricLabel}>Low Stock Items</Text>
            </View>

            <View style={[styles.metricCard, styles.cardDanger]}>
              <Text style={styles.metricIcon}>❌</Text>
              <Text style={styles.metricValue}>
                {inventorySummary ? inventorySummary.outOfStock : (dashboard?.outOfStockProducts ?? 0)}
              </Text>
              <Text style={styles.metricLabel}>Out of Stock</Text>
            </View>
          </View>

          {/* Quick Actions */}
          <Text style={styles.sectionTitle}>Quick Management</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={styles.actionCard}
              onPress={() =>
                navigation.navigate("OwnerTabs" as any, { screen: "OrdersTab" })
              }
              activeOpacity={0.8}
            >
              <Text style={styles.actionIcon}>📦</Text>
              <Text style={styles.actionTitle}>Manage Orders</Text>
              <Text style={styles.actionSub}>Accept & update delivery status</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() =>
                navigation.navigate("OwnerTabs" as any, { screen: "ProductsTab" })
              }
              activeOpacity={0.8}
            >
              <Text style={styles.actionIcon}>🛒</Text>
              <Text style={styles.actionTitle}>Products & Stock</Text>
              <Text style={styles.actionSub}>Update prices, quantity & photos</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate("OwnerProductForm", {})}
              activeOpacity={0.8}
            >
              <Text style={styles.actionIcon}>➕</Text>
              <Text style={styles.actionTitle}>Add New Item</Text>
              <Text style={styles.actionSub}>Upload new grocery item</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() =>
                navigation.navigate("OwnerTabs" as any, { screen: "CategoriesTab" })
              }
              activeOpacity={0.8}
            >
              <Text style={styles.actionIcon}>📂</Text>
              <Text style={styles.actionTitle}>Store Aisles</Text>
              <Text style={styles.actionSub}>Create & modify categories</Text>
            </TouchableOpacity>
          </View>

          {/* Recent Orders Section */}
          <View style={styles.recentHead}>
            <Text style={styles.sectionTitle}>Recent Orders</Text>
            <TouchableOpacity
              onPress={() =>
                navigation.navigate("OwnerTabs" as any, { screen: "OrdersTab" })
              }
            >
              <Text style={styles.viewAllLink}>View All →</Text>
            </TouchableOpacity>
          </View>

          {recentOrders.length === 0 ? (
            <View style={styles.emptyRecent}>
              <Text style={styles.emptyRecentText}>No recent orders recorded.</Text>
            </View>
          ) : (
            recentOrders.map((ord) => (
              <TouchableOpacity
                key={ord.id}
                style={styles.recentOrderCard}
                onPress={() =>
                  navigation.navigate("OwnerOrderDetails", { orderId: ord.id })
                }
                activeOpacity={0.8}
              >
                <View style={styles.recentOrderHead}>
                  <View>
                    <Text style={styles.recentOrderId}>
                      #{ord.id} • {ord.customerName}
                    </Text>
                    <Text style={styles.recentOrderTime}>
                      {formatDate(ord.createdAt)}
                    </Text>
                  </View>
                  <OrderStatusBadge status={ord.status} size="small" />
                </View>
                <View style={styles.recentOrderFooter}>
                  <Text style={styles.recentOrderItems}>
                    {ord.items.length} items • {ord.paymentMethod}
                  </Text>
                  <Text style={styles.recentOrderAmount}>
                    {formatCurrency(ord.total)}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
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
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#16A34A",
    marginRight: 8,
  },
  statusBannerText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#166534",
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 12,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  metricCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  cardSales: {
    borderColor: "#BFDBFE",
    backgroundColor: "#F0F7FF",
  },
  cardPending: {
    borderColor: "#FED7AA",
    backgroundColor: "#FFFBEB",
  },
  cardWarning: {
    borderColor: "#FDE68A",
  },
  cardDanger: {
    borderColor: "#FECACA",
  },
  metricIcon: {
    fontSize: 22,
    marginBottom: 6,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "900",
    color: "#0F172A",
  },
  metricLabel: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "600",
  },
  actionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 20,
  },
  actionCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 6,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  actionSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
    lineHeight: 14,
  },
  recentHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  viewAllLink: {
    color: "#1769E0",
    fontSize: 13,
    fontWeight: "700",
  },
  emptyRecent: {
    padding: 24,
    alignItems: "center",
  },
  emptyRecentText: {
    color: "#94A3B8",
    fontSize: 13,
  },
  recentOrderCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  recentOrderHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  recentOrderId: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  recentOrderTime: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  recentOrderFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 6,
    borderTopWidth: 1,
    borderColor: "#F8FAFC",
  },
  recentOrderItems: {
    fontSize: 12,
    color: "#64748B",
  },
  recentOrderAmount: {
    fontSize: 15,
    fontWeight: "900",
    color: "#0F1F35",
  },
  insightBanner: {
    backgroundColor: "#1E293B",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#334155",
  },
  insightHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  insightEmoji: {
    fontSize: 18,
  },
  insightTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FBBF24",
  },
  insightText: {
    fontSize: 13,
    color: "#E2E8F0",
    lineHeight: 18,
    marginBottom: 12,
  },
  insightBtn: {
    backgroundColor: "#F59E0B",
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: "flex-start",
  },
  insightBtnText: {
    color: "#1E293B",
    fontWeight: "800",
    fontSize: 12,
  },
});
