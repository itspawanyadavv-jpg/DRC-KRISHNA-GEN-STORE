import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  Image,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CustomerStackParamList } from "../../navigation/types";
import { productApi } from "../../api/productApi";
import { categoryApi } from "../../api/categoryApi";
import { storeApi } from "../../api/storeApi";
import { favoriteApi } from "../../api/favoriteApi";
import { Category, Product, ProductRecommendation, StoreInfo } from "../../types";
import { recommendationApi } from "../../api/recommendationApi";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { ProductCard } from "../../components/ProductCard";
import { CategoryChip } from "../../components/CategoryChip";
import { SearchBar } from "../../components/SearchBar";
import { LoadingState } from "../../components/LoadingState";
import { EmptyState } from "../../components/EmptyState";
import { formatCurrency } from "../../utils/formatters";
import { resolveMediaUrl } from "../../api/client";

type NavProp = NativeStackNavigationProp<CustomerStackParamList>;

export const HomeScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();
  const { user } = useAuth();
  const { cart, itemCount, addToCart, updateQuantity } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recommendations, setRecommendations] = useState<ProductRecommendation[]>([]);
  const [buyAgain, setBuyAgain] = useState<ProductRecommendation[]>([]);
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<Set<number>>(new Set());
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [prodRes, cats, info, recs, buyAgainRes, favRes] = await Promise.all([
        productApi.getProducts({
          categoryId: selectedCategory,
          q: searchQuery.trim() || undefined,
          size: 40,
        }),
        categoryApi.getCategories(),
        storeApi.getStoreInfo(),
        recommendationApi.getPersonalizedRecommendations(6).catch(() => []),
        user ? recommendationApi.getBuyAgain(6).catch(() => []) : Promise.resolve([]),
        user ? favoriteApi.getFavorites().catch(() => []) : Promise.resolve([]),
      ]);
      setProducts(prodRes.content || []);
      setCategories(cats || []);
      setStoreInfo(info);
      setRecommendations(recs || []);
      setBuyAgain(buyAgainRes || []);
      setFavoriteIds(new Set((favRes || []).map((f) => f.id)));
    } catch (error: any) {
      console.warn("Failed to load store catalog:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedCategory, searchQuery, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const getCartQuantity = (productId: number) => {
    return (cart?.items || [])
      .filter((i) => i.productId === productId)
      .reduce((sum, i) => sum + i.quantity, 0);
  };

  const handleToggleFavorite = async (productId: number) => {
    if (!user) return;
    try {
      const isFav = favoriteIds.has(productId);
      const updated = isFav
        ? await favoriteApi.removeFavorite(productId)
        : await favoriteApi.addFavorite(productId);
      setFavoriteIds(new Set(updated.map((f) => f.id)));
    } catch (e: any) {
      Alert.alert("Monthly List", e.message || "Could not update favorite.");
    }
  };

  const handleAddToCart = async (product: Product, variantId?: number) => {
    try {
      await addToCart(product.id, 1, variantId);
    } catch (e: any) {
      Alert.alert("Unable to add to cart", e.message || "Failed to add item.");
    }
  };

  const handleIncrement = async (product: Product, variantId?: number) => {
    const item = cart?.items?.find(
      (i) => i.productId === product.id && (i.variantId ?? undefined) === variantId
    );
    if (item) {
      try {
        await updateQuantity(item.itemId, item.quantity + 1);
      } catch (e: any) {
        Alert.alert("Quantity Error", e.message);
      }
    } else {
      await handleAddToCart(product, variantId);
    }
  };

  const handleDecrement = async (product: Product, variantId?: number) => {
    const item =
      cart?.items?.find(
        (i) => i.productId === product.id && (i.variantId ?? undefined) === variantId
      ) || cart?.items?.find((i) => i.productId === product.id);
    if (item) {
      try {
        await updateQuantity(item.itemId, item.quantity - 1);
      } catch (e: any) {
        Alert.alert("Quantity Error", e.message);
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* Premium Dark Header */}
      <View style={[styles.header, { paddingTop: Math.max(insets.top, 16) + 6 }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.storeName}>DRC Krishna Gen Store</Text>
            <Text style={styles.location}>
              📍 Fresh daily groceries • {user ? `Hi, ${user.name}` : "Welcome"}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.cartIconBtn}
            onPress={() => navigation.navigate("MainTabs" as any, { screen: "CartTab" })}
            activeOpacity={0.7}
          >
            <Text style={styles.cartIconText}>🛒</Text>
            {itemCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{itemCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchWrapper}>
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search milk, atta, rice, oil..."
            onClear={() => setSearchQuery("")}
          />
        </View>
      </View>

      {/* Main Body */}
      {loading ? (
        <LoadingState message="Loading fresh groceries..." />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.rowWrapper}
          contentContainerStyle={[
            styles.listContainer,
            { paddingBottom: insets.bottom + 80 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#1769E0"]}
            />
          }
          ListHeaderComponent={
            <View>
              {/* Delivery info announcement */}
              {storeInfo && (
                <View style={styles.storeInfoBanner}>
                  <Text style={styles.bannerEmoji}>{storeInfo.isOpenNow === false ? "🕒" : "⚡"}</Text>
                  <View style={styles.bannerText}>
                    <Text style={styles.bannerTitle}>
                      {storeInfo.isOpenNow === false
                        ? `Store Closed • Opens ${storeInfo.openTime ?? "07:00"}`
                        : `Open Now (${storeInfo.openTime ?? "07:00"} – ${storeInfo.closeTime ?? "22:00"})`}
                    </Text>
                    <Text style={styles.bannerSubtitle}>
                      Free delivery above {formatCurrency(storeInfo.freeDeliveryAbove)} • Within {storeInfo.deliveryRadiusKm} km
                    </Text>
                    {storeInfo.whatsappPhone ? (
                      <TouchableOpacity
                        onPress={() =>
                          Linking.openURL(
                            `https://wa.me/${storeInfo.whatsappPhone!.replace(/\D/g, "")}?text=${encodeURIComponent(
                              "Hello DRC Krishna Gen Store, I need help with an order."
                            )}`
                          )
                        }
                        style={{ marginTop: 4 }}
                      >
                        <Text style={{ color: "#15803D", fontWeight: "700", fontSize: 12 }}>
                          💬 Chat on WhatsApp Support →
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              )}

              {/* Recommended For You Section */}
              {recommendations.length > 0 && !searchQuery && (
                <View style={styles.recSection}>
                  <View style={styles.recHeaderRow}>
                    <Text style={styles.sectionTitle}>Recommended For You</Text>
                    <Text style={styles.recSubtitle}>Personalized picks</Text>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.recScroll}
                  >
                    {recommendations.map((rec) => {
                      const prod = {
                        id: rec.productId,
                        name: rec.name,
                        description: rec.description,
                        price: rec.price,
                        stock: rec.stock,
                        inStock: rec.inStock,
                        imageUrl: rec.imageUrl,
                        categoryId: rec.categoryId,
                        categoryName: rec.categoryName,
                        unit: rec.unit,
                      };
                      const mediaUrl = resolveMediaUrl(rec.imageUrl);
                      return (
                        <TouchableOpacity
                          key={`rec-${rec.productId}`}
                          style={styles.recCard}
                          onPress={() => navigation.navigate("ProductDetails", { product: prod })}
                          activeOpacity={0.85}
                        >
                          <View style={styles.recBadge}>
                            <Text style={styles.recBadgeText}>{rec.reason || "Trending"}</Text>
                          </View>
                          <View style={styles.recImageWrapper}>
                            {mediaUrl ? (
                              <Image source={{ uri: mediaUrl }} style={styles.recImage} resizeMode="contain" />
                            ) : (
                              <Text style={{ fontSize: 28 }}>🛒</Text>
                            )}
                          </View>
                          <Text style={styles.recName} numberOfLines={2}>{rec.name}</Text>
                          <View style={styles.recFooter}>
                            <Text style={styles.recPrice}>{formatCurrency(rec.price)}</Text>
                            <TouchableOpacity
                              style={styles.recAddBtn}
                              onPress={async () => {
                                await handleAddToCart(prod);
                                void recommendationApi.trackInteraction(rec.productId, "ADD_TO_CART");
                              }}
                            >
                              <Text style={styles.recAddBtnText}>+ Add</Text>
                            </TouchableOpacity>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Buy Again Section for returning users */}
              {buyAgain.length > 0 && !searchQuery && (
                <View style={styles.recSection}>
                  <View style={styles.recHeaderRow}>
                    <Text style={styles.sectionTitle}>Buy Again</Text>
                    <Text style={styles.recSubtitle}>Frequently ordered</Text>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.recScroll}
                  >
                    {buyAgain.map((rec) => {
                      const prod = {
                        id: rec.productId,
                        name: rec.name,
                        description: rec.description,
                        price: rec.price,
                        stock: rec.stock,
                        inStock: rec.inStock,
                        imageUrl: rec.imageUrl,
                        categoryId: rec.categoryId,
                        categoryName: rec.categoryName,
                        unit: rec.unit,
                      };
                      const mediaUrl = resolveMediaUrl(rec.imageUrl);
                      return (
                        <TouchableOpacity
                          key={`buy-again-${rec.productId}`}
                          style={styles.recCard}
                          onPress={() => navigation.navigate("ProductDetails", { product: prod })}
                          activeOpacity={0.85}
                        >
                          <View style={[styles.recBadge, { backgroundColor: "#F0FDF4" }]}>
                            <Text style={[styles.recBadgeText, { color: "#16A34A" }]}>Buy Again</Text>
                          </View>
                          <View style={styles.recImageWrapper}>
                            {mediaUrl ? (
                              <Image source={{ uri: mediaUrl }} style={styles.recImage} resizeMode="contain" />
                            ) : (
                              <Text style={{ fontSize: 28 }}>🛒</Text>
                            )}
                          </View>
                          <Text style={styles.recName} numberOfLines={2}>{rec.name}</Text>
                          <View style={styles.recFooter}>
                            <Text style={styles.recPrice}>{formatCurrency(rec.price)}</Text>
                            <TouchableOpacity
                              style={styles.recAddBtn}
                              onPress={() => handleAddToCart(prod)}
                            >
                              <Text style={styles.recAddBtnText}>+ Add</Text>
                            </TouchableOpacity>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Categories horizontal scroll */}
              <View style={styles.categoriesSection}>
                <Text style={styles.sectionTitle}>Categories</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.categoryScroll}
                >
                  <CategoryChip
                    label="All Items"
                    isSelected={selectedCategory === undefined}
                    onPress={() => setSelectedCategory(undefined)}
                  />
                  {categories.map((cat) => (
                    <CategoryChip
                      key={cat.id}
                      label={cat.name}
                      isSelected={selectedCategory === cat.id}
                      onPress={() => setSelectedCategory(cat.id)}
                    />
                  ))}
                </ScrollView>
              </View>

              {/* Section Header */}
              <View style={styles.productsHeader}>
                <Text style={styles.sectionTitle}>
                  {selectedCategory
                    ? categories.find((c) => c.id === selectedCategory)?.name || "Category Products"
                    : "Popular Essentials"}
                </Text>
                <Text style={styles.itemCountText}>
                  {products.length} {products.length === 1 ? "item" : "items"}
                </Text>
              </View>
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="🔍"
              title="No products found"
              message={
                searchQuery
                  ? `No items matching "${searchQuery}". Try a different keyword.`
                  : "No products currently available in this category."
              }
              actionLabel="View All Products"
              onAction={() => {
                setSearchQuery("");
                setSelectedCategory(undefined);
              }}
            />
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              quantityInCart={getCartQuantity(item.id)}
              isFavorite={favoriteIds.has(item.id)}
              onPress={() => navigation.navigate("ProductDetails", { product: item })}
              onAddToCart={(variantId) => handleAddToCart(item, variantId)}
              onIncrement={(variantId) => handleIncrement(item, variantId)}
              onDecrement={(variantId) => handleDecrement(item, variantId)}
              onToggleFavorite={user ? () => handleToggleFavorite(item.id) : undefined}
            />
          )}
        />
      )}

      {/* Floating Bottom Cart Bar */}
      {itemCount > 0 && (
        <TouchableOpacity
          style={[styles.floatingCartBar, { bottom: insets.bottom + 16 }]}
          onPress={() => navigation.navigate("MainTabs" as any, { screen: "CartTab" })}
          activeOpacity={0.9}
        >
          <View style={styles.cartBarLeft}>
            <View style={styles.cartCountPill}>
              <Text style={styles.cartCountPillText}>{itemCount}</Text>
            </View>
            <View>
              <Text style={styles.cartTotalText}>{formatCurrency(cart?.total || 0)}</Text>
              <Text style={styles.cartSubtext}>Plus taxes & delivery</Text>
            </View>
          </View>
          <View style={styles.cartBarRight}>
            <Text style={styles.viewCartText}>View Cart →</Text>
          </View>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    backgroundColor: "#0F1F35",
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  storeName: {
    fontSize: 21,
    fontWeight: "900",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  location: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
    fontWeight: "500",
  },
  cartIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  cartIconText: {
    fontSize: 20,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: "#1769E0",
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: "#0F1F35",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },
  searchWrapper: {
    marginTop: 2,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  rowWrapper: {
    justifyContent: "space-between",
  },
  storeInfoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  bannerEmoji: {
    fontSize: 24,
    marginRight: 10,
  },
  bannerText: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1E40AF",
  },
  bannerSubtitle: {
    fontSize: 11,
    color: "#3B82F6",
    marginTop: 2,
  },
  categoriesSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 10,
  },
  categoryScroll: {
    paddingRight: 16,
  },
  productsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  itemCountText: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
  },
  floatingCartBar: {
    position: "absolute",
    left: 16,
    right: 16,
    backgroundColor: "#1769E0",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#1769E0",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  cartBarLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  cartCountPill: {
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  cartCountPillText: {
    color: "#1769E0",
    fontWeight: "900",
    fontSize: 13,
  },
  cartTotalText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "900",
  },
  cartSubtext: {
    color: "#DBEAFE",
    fontSize: 10,
  },
  cartBarRight: {
    flexDirection: "row",
    alignItems: "center",
  },
  viewCartText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  recSection: {
    marginBottom: 20,
  },
  recHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginBottom: 8,
  },
  recSubtitle: {
    fontSize: 12,
    color: "#1769E0",
    fontWeight: "700",
  },
  recScroll: {
    paddingRight: 16,
    gap: 12,
  },
  recCard: {
    width: 150,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  recBadge: {
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: "flex-start",
    marginBottom: 6,
  },
  recBadgeText: {
    color: "#1D4ED8",
    fontSize: 9,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  recImageWrapper: {
    height: 90,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 8,
  },
  recImage: {
    width: "100%",
    height: "100%",
  },
  recName: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
    minHeight: 34,
    lineHeight: 17,
  },
  recFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  recPrice: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F1F35",
  },
  recAddBtn: {
    backgroundColor: "#1769E0",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  recAddBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
});
