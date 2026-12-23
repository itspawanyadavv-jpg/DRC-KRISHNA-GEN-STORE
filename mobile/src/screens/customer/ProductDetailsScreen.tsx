import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CustomerStackParamList } from "../../navigation/types";
import { Product, ProductRecommendation } from "../../types";
import { recommendationApi } from "../../api/recommendationApi";
import { resolveMediaUrl } from "../../api/client";
import { formatCurrency } from "../../utils/formatters";
import { useCart } from "../../context/CartContext";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";

type Props = NativeStackScreenProps<CustomerStackParamList, "ProductDetails">;

export const ProductDetailsScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { product } = route.params;
  const { cart, addToCart, updateQuantity } = useCart();

  const [adding, setAdding] = useState(false);
  const [fbt, setFbt] = useState<ProductRecommendation[]>([]);
  const [similar, setSimilar] = useState<ProductRecommendation[]>([]);

  useEffect(() => {
    void recommendationApi.trackInteraction(product.id, "VIEW");
    recommendationApi.getFrequentlyBoughtTogether(product.id, 4).then(setFbt).catch(() => {});
    recommendationApi.getSimilarProducts(product.id, 4).then(setSimilar).catch(() => {});
  }, [product.id]);

  const cartItem = cart?.items?.find((i) => i.productId === product.id);
  const currentQuantity = cartItem?.quantity || 0;

  const mediaUrl = resolveMediaUrl(product.imageUrl);

  const handleAdd = async () => {
    try {
      setAdding(true);
      await addToCart(product.id, 1);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to add to cart.");
    } finally {
      setAdding(false);
    }
  };

  const handleUpdate = async (newQty: number) => {
    if (!cartItem) return;
    try {
      setAdding(true);
      await updateQuantity(cartItem.itemId, newQty);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to update quantity.");
    } finally {
      setAdding(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Product Details"
        leftAction={{
          icon: "←",
          onPress: () => navigation.goBack(),
        }}
        rightAction={{
          icon: "🛒",
          onPress: () => navigation.navigate("MainTabs" as any, { screen: "CartTab" }),
        }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 90 },
        ]}
      >
        {/* Product Image */}
        <View style={styles.imageCard}>
          {mediaUrl ? (
            <Image
              source={{ uri: mediaUrl }}
              style={styles.image}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.placeholderEmoji}>🛍️</Text>
            </View>
          )}
        </View>

        <View style={styles.card}>
          {product.categoryName ? (
            <Text style={styles.category}>{product.categoryName}</Text>
          ) : null}
          <Text style={styles.name}>{product.name}</Text>

          <View style={styles.priceRow}>
            <Text style={styles.price}>{formatCurrency(product.price)}</Text>
            <View
              style={[
                styles.stockBadge,
                product.inStock ? styles.stockIn : styles.stockOut,
              ]}
            >
              <Text
                style={[
                  styles.stockBadgeText,
                  product.inStock ? styles.stockInText : styles.stockOutText,
                ]}
              >
                {product.inStock
                  ? `${product.stock} units available`
                  : "Out of Stock"}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionHeading}>Product Description</Text>
          <Text style={styles.description}>
            {product.description?.trim() ||
              "Fresh and premium quality grocery product sourced directly. Guaranteed satisfaction and best local market prices from DRC Krishna Gen Store."}
          </Text>

          <View style={styles.highlights}>
            <View style={styles.highlightItem}>
              <Text style={styles.highlightEmoji}>🚚</Text>
              <View>
                <Text style={styles.highlightTitle}>Fast Local Delivery</Text>
                <Text style={styles.highlightDesc}>Within 30-60 minutes</Text>
              </View>
            </View>
            <View style={styles.highlightItem}>
              <Text style={styles.highlightEmoji}>💯</Text>
              <View>
                <Text style={styles.highlightTitle}>100% Genuine Quality</Text>
                <Text style={styles.highlightDesc}>Direct store stock</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Frequently Bought Together */}
        {fbt.length > 0 && (
          <View style={styles.recContainer}>
            <Text style={styles.recHeading}>Frequently Bought Together</Text>
            <Text style={styles.recSubheading}>Pairs well with {product.name}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recScroll}>
              {fbt.map((item) => {
                const prod = {
                  id: item.productId,
                  name: item.name,
                  description: item.description,
                  price: item.price,
                  stock: item.stock,
                  inStock: item.inStock,
                  imageUrl: item.imageUrl,
                  categoryId: item.categoryId,
                  categoryName: item.categoryName,
                  unit: item.unit,
                };
                const imgUrl = resolveMediaUrl(item.imageUrl);
                return (
                  <TouchableOpacity
                    key={`fbt-${item.productId}`}
                    style={styles.recCard}
                    onPress={() => navigation.push("ProductDetails", { product: prod })}
                  >
                    <View style={styles.recImageWrap}>
                      {imgUrl ? (
                        <Image source={{ uri: imgUrl }} style={styles.recImg} resizeMode="contain" />
                      ) : (
                        <Text style={{ fontSize: 24 }}>🛒</Text>
                      )}
                    </View>
                    <Text style={styles.recCardName} numberOfLines={2}>{item.name}</Text>
                    <View style={styles.recCardFooter}>
                      <Text style={styles.recCardPrice}>{formatCurrency(item.price)}</Text>
                      <TouchableOpacity
                        style={styles.recCardBtn}
                        onPress={async () => {
                          try {
                            await addToCart(item.productId, 1);
                            void recommendationApi.trackInteraction(item.productId, "ADD_TO_CART");
                            Alert.alert("Added", `${item.name} added to cart`);
                          } catch (e: any) {
                            Alert.alert("Error", e.message);
                          }
                        }}
                      >
                        <Text style={styles.recCardBtnText}>+ Add</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Similar Products */}
        {similar.length > 0 && (
          <View style={styles.recContainer}>
            <Text style={styles.recHeading}>Similar Products</Text>
            <Text style={styles.recSubheading}>More choices in this category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recScroll}>
              {similar.map((item) => {
                const prod = {
                  id: item.productId,
                  name: item.name,
                  description: item.description,
                  price: item.price,
                  stock: item.stock,
                  inStock: item.inStock,
                  imageUrl: item.imageUrl,
                  categoryId: item.categoryId,
                  categoryName: item.categoryName,
                  unit: item.unit,
                };
                const imgUrl = resolveMediaUrl(item.imageUrl);
                return (
                  <TouchableOpacity
                    key={`sim-${item.productId}`}
                    style={styles.recCard}
                    onPress={() => navigation.push("ProductDetails", { product: prod })}
                  >
                    <View style={styles.recImageWrap}>
                      {imgUrl ? (
                        <Image source={{ uri: imgUrl }} style={styles.recImg} resizeMode="contain" />
                      ) : (
                        <Text style={{ fontSize: 24 }}>🛒</Text>
                      )}
                    </View>
                    <Text style={styles.recCardName} numberOfLines={2}>{item.name}</Text>
                    <View style={styles.recCardFooter}>
                      <Text style={styles.recCardPrice}>{formatCurrency(item.price)}</Text>
                      <TouchableOpacity
                        style={styles.recCardBtn}
                        onPress={async () => {
                          try {
                            await addToCart(item.productId, 1);
                            Alert.alert("Added", `${item.name} added to cart`);
                          } catch (e: any) {
                            Alert.alert("Error", e.message);
                          }
                        }}
                      >
                        <Text style={styles.recCardBtnText}>+ Add</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      {/* Sticky Bottom Actions */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 14) }]}>
        <View style={styles.totalPreview}>
          <Text style={styles.totalLabel}>Price</Text>
          <Text style={styles.totalAmount}>{formatCurrency(product.price)}</Text>
        </View>

        {product.inStock ? (
          currentQuantity > 0 ? (
            <View style={styles.stepperContainer}>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => handleUpdate(currentQuantity - 1)}
                disabled={adding}
              >
                <Text style={styles.stepperBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.stepperValue}>{currentQuantity}</Text>
              <TouchableOpacity
                style={styles.stepperBtn}
                onPress={() => handleUpdate(currentQuantity + 1)}
                disabled={adding || currentQuantity >= product.stock}
              >
                <Text
                  style={[
                    styles.stepperBtnText,
                    currentQuantity >= product.stock && styles.stepperDisabled,
                  ]}
                >
                  +
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Button
              title="Add to Cart"
              onPress={handleAdd}
              isLoading={adding}
              size="large"
              style={styles.actionBtn}
            />
          )
        ) : (
          <Button
            title="Out of Stock"
            onPress={() => {}}
            disabled
            size="large"
            style={styles.actionBtn}
          />
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  scrollContent: {
    padding: 16,
  },
  imageCard: {
    height: 260,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  image: {
    width: "90%",
    height: "90%",
  },
  imagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderEmoji: {
    fontSize: 64,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  category: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  name: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0F172A",
    marginTop: 4,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  price: {
    fontSize: 24,
    fontWeight: "900",
    color: "#0F1F35",
  },
  stockBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  stockIn: {
    backgroundColor: "#DCFCE7",
  },
  stockOut: {
    backgroundColor: "#FEE2E2",
  },
  stockBadgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  stockInText: {
    color: "#166534",
  },
  stockOutText: {
    color: "#991B1B",
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 18,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: "#475569",
    lineHeight: 22,
  },
  highlights: {
    marginTop: 20,
    gap: 12,
    backgroundColor: "#F8FAFC",
    padding: 16,
    borderRadius: 14,
  },
  highlightItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  highlightEmoji: {
    fontSize: 24,
  },
  highlightTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1E293B",
  },
  highlightDesc: {
    fontSize: 12,
    color: "#64748B",
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    paddingTop: 12,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  totalPreview: {
    flex: 1,
  },
  totalLabel: {
    fontSize: 12,
    color: "#64748B",
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: "900",
    color: "#0F1F35",
  },
  actionBtn: {
    flex: 1.2,
  },
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: 6,
    borderWidth: 1,
    borderColor: "#BFDBFE",
    flex: 1.2,
    justifyContent: "space-between",
  },
  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: "#1769E0",
    alignItems: "center",
    justifyContent: "center",
  },
  stepperBtnText: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "700",
  },
  stepperDisabled: {
    opacity: 0.5,
  },
  stepperValue: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1E40AF",
  },
  recContainer: {
    marginTop: 20,
  },
  recHeading: {
    fontSize: 17,
    fontWeight: "800",
    color: "#0F172A",
  },
  recSubheading: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 10,
  },
  recScroll: {
    gap: 12,
  },
  recCard: {
    width: 140,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  recImageWrap: {
    height: 80,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
    overflow: "hidden",
  },
  recImg: {
    width: "100%",
    height: "100%",
  },
  recCardName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
    minHeight: 32,
    lineHeight: 16,
  },
  recCardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  recCardPrice: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F1F35",
  },
  recCardBtn: {
    backgroundColor: "#1769E0",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  recCardBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
});
