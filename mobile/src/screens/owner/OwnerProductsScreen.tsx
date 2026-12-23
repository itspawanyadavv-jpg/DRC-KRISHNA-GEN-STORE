import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Image,
  RefreshControl,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { OwnerStackParamList } from "../../navigation/types";
import { productApi } from "../../api/productApi";
import { categoryApi } from "../../api/categoryApi";
import { inventoryApi } from "../../api/inventoryApi";
import { resolveMediaUrl } from "../../api/client";
import { Product, Category } from "../../types";
import { Header } from "../../components/Header";
import { SearchBar } from "../../components/SearchBar";
import { CategoryChip } from "../../components/CategoryChip";
import { LoadingState } from "../../components/LoadingState";
import { EmptyState } from "../../components/EmptyState";
import { formatCurrency } from "../../utils/formatters";

type NavProp = NativeStackNavigationProp<OwnerStackParamList>;

export const OwnerProductsScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | undefined>(undefined);
  const [onlyLowStock, setOnlyLowStock] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [restockProduct, setRestockProduct] = useState<Product | null>(null);
  const [restockQty, setRestockQty] = useState("10");

  const loadData = useCallback(async () => {
    try {
      const [res, cats] = await Promise.all([
        productApi.getProducts({
          q: query.trim() || undefined,
          categoryId: selectedCat,
          size: 60,
        }),
        categoryApi.getCategories(),
      ]);
      setProducts(res.content || []);
      setCategories(cats || []);
    } catch (e: any) {
      console.warn("Failed to load products:", e);
      Alert.alert("Error", e.message || "Failed to load products.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [query, selectedCat]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleHideProduct = (product: Product) => {
    Alert.alert(
      "Hide Product",
      `Hide "${product.name}" from the store catalog? Customers will not see it.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Hide Product",
          style: "destructive",
          onPress: async () => {
            try {
              await productApi.deleteProduct(product.id);
              await loadData();
              Alert.alert("Updated", `"${product.name}" has been hidden.`);
            } catch (e: any) {
              Alert.alert("Action Failed", e.message);
            }
          },
        },
      ]
    );
  };

  const displayedProducts = onlyLowStock
    ? products.filter((p) => !p.inStock || p.stock <= (p.reorderLevel || 5))
    : products;

  const handleConfirmRestock = async () => {
    if (!restockProduct) return;
    const qty = Number(restockQty);
    if (isNaN(qty) || qty <= 0) {
      Alert.alert("Invalid Quantity", "Please enter a positive number of units to restock.");
      return;
    }
    try {
      await inventoryApi.adjustStock(restockProduct.id, {
        movementType: "STOCK_IN",
        quantity: qty,
        reason: "Mobile owner quick restock",
      });
      Alert.alert("Success", `Restocked +${qty} units of ${restockProduct.name}.`);
      setRestockProduct(null);
      await loadData();
    } catch (e: any) {
      Alert.alert("Restock Failed", e.message || "Failed to update stock");
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Products & Inventory"
        subtitle="Manage grocery catalogue and stock levels"
        rightAction={{
          label: "+ Add",
          onPress: () => navigation.navigate("OwnerProductForm", {}),
        }}
      />

      {/* Search & Category Filter */}
      <View style={styles.searchSection}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onSubmit={loadData}
          onClear={() => setQuery("")}
          placeholder="Search products by name..."
        />
      </View>

      <View style={styles.catScrollWrapper}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[{ id: -1, name: "All Aisles" }, ...categories]}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.catScroll}
          ListHeaderComponent={
            <TouchableOpacity
              style={[styles.lowStockToggle, onlyLowStock && styles.lowStockToggleActive]}
              onPress={() => setOnlyLowStock(!onlyLowStock)}
            >
              <Text style={[styles.lowStockToggleText, onlyLowStock && styles.lowStockToggleTextActive]}>
                ⚠️ Low Stock Only
              </Text>
            </TouchableOpacity>
          }
          renderItem={({ item }) => (
            <CategoryChip
              label={item.name}
              isSelected={
                item.id === -1 ? selectedCat === undefined : selectedCat === item.id
              }
              onPress={() => setSelectedCat(item.id === -1 ? undefined : item.id)}
            />
          )}
        />
      </View>

      {loading ? (
        <LoadingState message="Loading inventory..." />
      ) : (
        <FlatList
          data={displayedProducts}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 80 },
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
              icon="🛒"
              title="No Products Found"
              message={
                query
                  ? `No items matching "${query}".`
                  : onlyLowStock
                  ? "Great news! No products are currently below reorder thresholds."
                  : "No products exist in this category. Add a new item to get started."
              }
              actionLabel={onlyLowStock ? "Show All Products" : "+ Add New Product"}
              onAction={() => {
                if (onlyLowStock) setOnlyLowStock(false);
                else navigation.navigate("OwnerProductForm", {});
              }}
            />
          }
          renderItem={({ item }) => {
            const mediaUrl = resolveMediaUrl(item.imageUrl);
            const isOutOfStock = !item.inStock || item.stock <= 0;
            const isLowStock = item.inStock && item.stock <= (item.reorderLevel || 5);

            return (
              <View style={styles.productCard}>
                <View style={styles.imageBox}>
                  {mediaUrl ? (
                    <Image
                      source={{ uri: mediaUrl }}
                      style={styles.image}
                      resizeMode="contain"
                    />
                  ) : (
                    <Text style={styles.placeholderEmoji}>📦</Text>
                  )}
                </View>

                <View style={styles.productInfo}>
                  <Text style={styles.categoryName}>
                    {item.categoryName || "General Store"}
                  </Text>
                  <Text style={styles.productName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text style={styles.productPrice}>
                    {formatCurrency(item.price)}
                  </Text>

                  <View
                    style={[
                      styles.stockPill,
                      isOutOfStock
                        ? styles.stockOut
                        : isLowStock
                        ? styles.stockLow
                        : styles.stockOk,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stockPillText,
                        isOutOfStock
                          ? styles.stockOutText
                          : isLowStock
                          ? styles.stockLowText
                          : styles.stockOkText,
                      ]}
                    >
                      {isOutOfStock
                        ? "Out of Stock (0)"
                        : isLowStock
                        ? `Low: ${item.stock} ${item.unit || "units"}`
                        : `Stock: ${item.stock} ${item.unit || "units"}`}
                    </Text>
                  </View>
                </View>

                <View style={styles.actionsCol}>
                  <TouchableOpacity
                    style={styles.restockBtn}
                    onPress={() => {
                      setRestockProduct(item);
                      setRestockQty("10");
                    }}
                  >
                    <Text style={styles.restockBtnText}>+ Restock</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.editBtn}
                    onPress={() =>
                      navigation.navigate("OwnerProductForm", { product: item })
                    }
                  >
                    <Text style={styles.editBtnText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.hideBtn}
                    onPress={() => handleHideProduct(item)}
                  >
                    <Text style={styles.hideBtnText}>Hide</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Restock Modal */}
      {restockProduct && (
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Restock Inventory</Text>
            <Text style={styles.modalProduct}>{restockProduct.name}</Text>
            <Text style={styles.modalCurrentStock}>
              Current Stock: {restockProduct.stock} {restockProduct.unit || "units"}
            </Text>

            <View style={styles.presetRow}>
              {[5, 10, 25, 50].map((num) => (
                <TouchableOpacity
                  key={`preset-${num}`}
                  style={[styles.presetBtn, restockQty === String(num) && styles.presetBtnActive]}
                  onPress={() => setRestockQty(String(num))}
                >
                  <Text style={[styles.presetBtnText, restockQty === String(num) && styles.presetBtnTextActive]}>
                    +{num}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRestockProduct(null)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmBtn}
                onPress={handleConfirmRestock}
              >
                <Text style={styles.modalConfirmText}>Confirm Restock</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  searchSection: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  catScrollWrapper: {
    paddingVertical: 10,
  },
  catScroll: {
    paddingHorizontal: 16,
  },
  list: {
    padding: 16,
    paddingTop: 4,
  },
  productCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  imageBox: {
    width: 68,
    height: 68,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginRight: 12,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  placeholderEmoji: {
    fontSize: 28,
  },
  productInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  productName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    marginTop: 2,
  },
  productPrice: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F1F35",
    marginTop: 3,
  },
  stockPill: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
  },
  stockOk: {
    backgroundColor: "#DCFCE7",
  },
  stockLow: {
    backgroundColor: "#FEF3C7",
  },
  stockOut: {
    backgroundColor: "#FEE2E2",
  },
  stockPillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  stockOkText: {
    color: "#166534",
  },
  stockLowText: {
    color: "#B45309",
  },
  stockOutText: {
    color: "#991B1B",
  },
  actionsCol: {
    gap: 8,
    marginLeft: 8,
  },
  editBtn: {
    backgroundColor: "#EFF6FF",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    alignItems: "center",
  },
  editBtnText: {
    color: "#1769E0",
    fontSize: 12,
    fontWeight: "800",
  },
  hideBtn: {
    backgroundColor: "#FEF2F2",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#FCA5A5",
    alignItems: "center",
  },
  hideBtnText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "800",
  },
  restockBtn: {
    backgroundColor: "#DCFCE7",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#86EFAC",
    alignItems: "center",
  },
  restockBtnText: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "800",
  },
  lowStockToggle: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    marginRight: 8,
  },
  lowStockToggleActive: {
    backgroundColor: "#FEF3C7",
    borderColor: "#F59E0B",
  },
  lowStockToggleText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#64748B",
  },
  lowStockToggleTextActive: {
    color: "#B45309",
  },
  modalBackdrop: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    zIndex: 99,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4,
  },
  modalProduct: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1769E0",
  },
  modalCurrentStock: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
    marginBottom: 16,
  },
  presetRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
  },
  presetBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  presetBtnActive: {
    backgroundColor: "#1769E0",
    borderColor: "#1769E0",
  },
  presetBtnText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#334155",
  },
  presetBtnTextActive: {
    color: "#FFFFFF",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#64748B",
  },
  modalConfirmBtn: {
    flex: 1.5,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#166534",
    alignItems: "center",
  },
  modalConfirmText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
});
