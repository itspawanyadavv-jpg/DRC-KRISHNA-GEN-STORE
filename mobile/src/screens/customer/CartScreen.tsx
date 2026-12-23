import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  Image,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CustomerStackParamList } from "../../navigation/types";
import { useCart } from "../../context/CartContext";
import { storeApi } from "../../api/storeApi";
import { StoreInfo, CartItem, ProductRecommendation } from "../../types";
import { recommendationApi } from "../../api/recommendationApi";
import { resolveMediaUrl } from "../../api/client";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { ConfirmModal } from "../../components/ConfirmModal";
import { formatCurrency } from "../../utils/formatters";

type NavProp = NativeStackNavigationProp<CustomerStackParamList>;

export const CartScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();
  const { cart, isLoading, refreshCart, updateQuantity, clearCart, addToCart } = useCart();

  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [clearModalVisible, setClearModalVisible] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);
  const [fbt, setFbt] = useState<ProductRecommendation[]>([]);

  useEffect(() => {
    storeApi.getStoreInfo().then(setStoreInfo).catch(() => {});
    refreshCart();
  }, []);

  useEffect(() => {
    const currentItems = cart?.items || [];
    if (currentItems.length > 0) {
      recommendationApi
        .getFrequentlyBoughtTogether(currentItems[0].productId, 4)
        .then((data) => {
          const inCart = new Set(currentItems.map((i) => i.productId));
          setFbt((data || []).filter((d) => !inCart.has(d.productId)));
        })
        .catch(() => {});
    } else {
      setFbt([]);
    }
  }, [cart?.items]);

  const handleUpdate = async (item: CartItem, newQty: number) => {
    if (newQty < 0) return;
    try {
      setUpdatingItemId(item.itemId);
      await updateQuantity(item.itemId, newQty);
    } catch (e: any) {
      Alert.alert("Unable to update", e.message || "Failed to update item quantity.");
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleConfirmClear = async () => {
    try {
      await clearCart();
      setClearModalVisible(false);
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to clear cart.");
    }
  };

  const items = cart?.items || [];
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);

  // Delivery fee calculation based on store rules
  const freeThreshold = storeInfo?.freeDeliveryAbove ?? 500;
  const standardFee = storeInfo?.deliveryFee ?? 30;
  const minOrder = storeInfo?.minOrderValue ?? 100;

  const isFreeDelivery = subtotal >= freeThreshold;
  const deliveryFee = items.length === 0 ? 0 : isFreeDelivery ? 0 : standardFee;
  const finalTotal = subtotal + deliveryFee;
  const amountNeededForFree = Math.max(0, freeThreshold - subtotal);
  const isBelowMinOrder = subtotal < minOrder;

  return (
    <View style={styles.container}>
      <Header
        title="My Shopping Cart"
        subtitle={items.length > 0 ? `${items.length} items in cart` : undefined}
        rightAction={
          items.length > 0
            ? {
                label: "Clear",
                onPress: () => setClearModalVisible(true),
              }
            : undefined
        }
      />

      {items.length === 0 ? (
        <EmptyState
          icon="🛒"
          title="Your Cart is Empty"
          message="Looks like you haven't added any groceries to your cart yet. Explore our fresh essentials!"
          actionLabel="Start Shopping"
          onAction={() => navigation.navigate("MainTabs" as any, { screen: "HomeTab" })}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => String(item.itemId)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 120 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshCart}
              colors={["#1769E0"]}
            />
          }
          ListHeaderComponent={
            <View>
              {/* Free delivery tracker */}
              {!isFreeDelivery && amountNeededForFree > 0 ? (
                <View style={styles.deliveryProgressCard}>
                  <Text style={styles.deliveryProgressEmoji}>🚚</Text>
                  <View style={styles.deliveryProgressText}>
                    <Text style={styles.deliveryProgressTitle}>
                      Add {formatCurrency(amountNeededForFree)} more for FREE Delivery!
                    </Text>
                    <View style={styles.progressBarBg}>
                      <View
                        style={[
                          styles.progressBarFill,
                          {
                            width: `${Math.min(100, (subtotal / freeThreshold) * 100)}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              ) : (
                <View style={styles.freeDeliveryQualified}>
                  <Text style={styles.qualifiedEmoji}>🎉</Text>
                  <Text style={styles.qualifiedText}>
                    You unlocked FREE home delivery!
                  </Text>
                </View>
              )}
            </View>
          }
          renderItem={({ item }) => {
            const isUpdating = updatingItemId === item.itemId;

            return (
              <View style={styles.itemCard}>
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={2}>
                    {item.name}
                  </Text>
                  <Text style={styles.itemPricePerUnit}>
                    {formatCurrency(item.price)} each
                  </Text>
                  <Text style={styles.itemLineTotal}>
                    {formatCurrency(item.lineTotal)}
                  </Text>
                </View>

                {/* Stepper */}
                <View style={styles.stepperWrapper}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => handleUpdate(item, item.quantity - 1)}
                    disabled={isUpdating}
                  >
                    <Text style={styles.stepBtnText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.stepQty}>{item.quantity}</Text>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => handleUpdate(item, item.quantity + 1)}
                    disabled={isUpdating || item.quantity >= item.availableStock}
                  >
                    <Text
                      style={[
                        styles.stepBtnText,
                        item.quantity >= item.availableStock && styles.stepBtnDisabled,
                      ]}
                    >
                      +
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
          ListFooterComponent={
            <View>
              {fbt.length > 0 && (
                <View style={styles.fbtSection}>
                  <Text style={styles.fbtTitle}>You May Also Need</Text>
                  <Text style={styles.fbtSubtitle}>Frequently bought with your cart items</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fbtScroll}>
                    {fbt.map((item) => {
                      const imgUrl = resolveMediaUrl(item.imageUrl);
                      return (
                        <View key={`cart-fbt-${item.productId}`} style={styles.fbtCard}>
                          <View style={styles.fbtImageWrapper}>
                            {imgUrl ? (
                              <Image source={{ uri: imgUrl }} style={styles.fbtImage} resizeMode="contain" />
                            ) : (
                              <Text style={{ fontSize: 24 }}>🛒</Text>
                            )}
                          </View>
                          <Text style={styles.fbtName} numberOfLines={2}>{item.name}</Text>
                          <View style={styles.fbtFooter}>
                            <Text style={styles.fbtPrice}>{formatCurrency(item.price)}</Text>
                            <TouchableOpacity
                              style={styles.fbtAddBtn}
                              onPress={async () => {
                                try {
                                  await addToCart(item.productId, 1);
                                  void recommendationApi.trackInteraction(item.productId, "ADD_TO_CART");
                                } catch (e: any) {
                                  Alert.alert("Error", e.message);
                                }
                              }}
                            >
                              <Text style={styles.fbtAddBtnText}>+ Add</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              <View style={styles.billCard}>
                <Text style={styles.billHeading}>Bill Summary</Text>

              <View style={styles.billRow}>
                <Text style={styles.billLabel}>Item Subtotal</Text>
                <Text style={styles.billValue}>{formatCurrency(subtotal)}</Text>
              </View>

              <View style={styles.billRow}>
                <Text style={styles.billLabel}>Delivery Fee</Text>
                <Text
                  style={[
                    styles.billValue,
                    isFreeDelivery && styles.freeDeliveryValue,
                  ]}
                >
                  {isFreeDelivery ? "FREE" : formatCurrency(deliveryFee)}
                </Text>
              </View>

              <View style={styles.billDivider} />

              <View style={styles.billRow}>
                <Text style={styles.billTotalLabel}>To Pay</Text>
                <Text style={styles.billTotalValue}>
                  {formatCurrency(finalTotal)}
                </Text>
              </View>

              {isBelowMinOrder && (
                <View style={styles.minOrderWarning}>
                  <Text style={styles.minOrderWarningText}>
                    ⚠️ Minimum order amount is {formatCurrency(minOrder)}. Please add more items to proceed.
                  </Text>
                </View>
              )}
            </View>
          </View>
          }
        />
      )}

      {/* Sticky Bottom Checkout Footer */}
      {items.length > 0 && (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.footerTotal}>
            <Text style={styles.footerLabel}>Total Amount</Text>
            <Text style={styles.footerAmount}>{formatCurrency(finalTotal)}</Text>
          </View>
          <Button
            title={isBelowMinOrder ? `Min ${formatCurrency(minOrder)}` : "Proceed to Checkout →"}
            onPress={() => navigation.navigate("Checkout")}
            disabled={isBelowMinOrder}
            size="large"
            style={styles.checkoutBtn}
          />
        </View>
      )}

      <ConfirmModal
        visible={clearModalVisible}
        title="Clear Cart?"
        message="Are you sure you want to remove all items from your cart?"
        confirmLabel="Clear Cart"
        isDestructive
        onConfirm={handleConfirmClear}
        onCancel={() => setClearModalVisible(false)}
      />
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
  deliveryProgressCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  deliveryProgressEmoji: {
    fontSize: 24,
    marginRight: 10,
  },
  deliveryProgressText: {
    flex: 1,
  },
  deliveryProgressTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1E40AF",
    marginBottom: 6,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: "#DBEAFE",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#1769E0",
    borderRadius: 3,
  },
  freeDeliveryQualified: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },
  qualifiedEmoji: {
    fontSize: 20,
    marginRight: 8,
  },
  qualifiedText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#166534",
  },
  itemCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  itemInfo: {
    flex: 1,
    marginRight: 12,
  },
  itemName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  itemPricePerUnit: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  itemLineTotal: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F1F35",
    marginTop: 4,
  },
  stepperWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    padding: 4,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    elevation: 1,
  },
  stepBtnText: {
    fontSize: 18,
    fontWeight: "800",
    color: "#1769E0",
  },
  stepBtnDisabled: {
    opacity: 0.4,
  },
  stepQty: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    marginHorizontal: 12,
  },
  billCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 18,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  billHeading: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 12,
  },
  billRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  billLabel: {
    fontSize: 14,
    color: "#64748B",
  },
  billValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  freeDeliveryValue: {
    color: "#16A34A",
  },
  billDivider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 10,
  },
  billTotalLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  billTotalValue: {
    fontSize: 20,
    fontWeight: "900",
    color: "#0F1F35",
  },
  minOrderWarning: {
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    padding: 10,
    marginTop: 12,
  },
  minOrderWarningText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
  },
  footer: {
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
  footerTotal: {
    flex: 1,
  },
  footerLabel: {
    fontSize: 12,
    color: "#64748B",
  },
  footerAmount: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0F1F35",
  },
  checkoutBtn: {
    flex: 1.4,
  },
  fbtSection: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  fbtTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  fbtSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 12,
  },
  fbtScroll: {
    gap: 12,
  },
  fbtCard: {
    width: 130,
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  fbtImageWrapper: {
    height: 70,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
    overflow: "hidden",
  },
  fbtImage: {
    width: "100%",
    height: "100%",
  },
  fbtName: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0F172A",
    minHeight: 30,
    lineHeight: 15,
  },
  fbtFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
  },
  fbtPrice: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F1F35",
  },
  fbtAddBtn: {
    backgroundColor: "#1769E0",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  fbtAddBtnText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },
});
