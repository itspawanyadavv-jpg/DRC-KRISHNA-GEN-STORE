import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { WebView } from "react-native-webview";
import { CustomerStackParamList } from "../../navigation/types";
import { useCart } from "../../context/CartContext";
import { addressApi } from "../../api/addressApi";
import { couponApi } from "../../api/couponApi";
import { orderApi } from "../../api/orderApi";
import { paymentApi } from "../../api/paymentApi";
import { storeApi } from "../../api/storeApi";
import { Address, Coupon, CouponValidation, Order, PaymentMethod, PaymentSession, StoreInfo } from "../../types";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { LoadingState } from "../../components/LoadingState";
import { formatCurrency } from "../../utils/formatters";

type Props = NativeStackScreenProps<CustomerStackParamList, "Checkout">;

export const CheckoutScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { cart, refreshCart } = useCart();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [activeCoupons, setActiveCoupons] = useState<Coupon[]>([]);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidation | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);

  // Razorpay payment flow state
  const [activePayment, setActivePayment] = useState<{
    order: Order;
    session: PaymentSession;
  } | null>(null);

  useEffect(() => {
    async function initCheckout() {
      try {
        const [addrList, info, couponList] = await Promise.all([
          addressApi.getAddresses(),
          storeApi.getStoreInfo(),
          couponApi.getActiveCoupons(),
        ]);
        setAddresses(addrList || []);
        if (addrList && addrList.length > 0) {
          setSelectedAddress(addrList[0]);
        }
        setStoreInfo(info);
        setActiveCoupons(couponList || []);
      } catch (e: any) {
        Alert.alert("Checkout Error", e.message || "Failed to load checkout details.");
      } finally {
        setLoading(false);
      }
    }
    initCheckout();
  }, []);

  const items = cart?.items || [];
  const subtotal = items.reduce((sum, i) => sum + i.lineTotal, 0);

  const freeThreshold = storeInfo?.freeDeliveryAbove ?? 500;
  const standardFee = storeInfo?.deliveryFee ?? 30;
  const minOrder = storeInfo?.minOrderValue ?? 100;
  const isFreeDelivery = subtotal >= freeThreshold;
  const deliveryFee = items.length === 0 ? 0 : isFreeDelivery ? 0 : standardFee;
  const discount = appliedCoupon?.valid ? appliedCoupon.discountAmount : 0;
  const grandTotal = Math.max(0, subtotal - discount + deliveryFee);

  const handleApplyCoupon = async (override?: string) => {
    const code = (override ?? couponInput).trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    setCouponFeedback(null);
    try {
      const res = await couponApi.validateCoupon(code, subtotal);
      if (res.valid) {
        setAppliedCoupon(res);
        setCouponInput(res.code);
        setCouponFeedback(res.message);
      } else {
        setAppliedCoupon(null);
        setCouponFeedback(res.message);
      }
    } catch (e: any) {
      setAppliedCoupon(null);
      setCouponFeedback(e.message || "Could not validate coupon");
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      Alert.alert("Address Required", "Please select or add a delivery address.");
      return;
    }

    if (subtotal < minOrder) {
      Alert.alert(
        "Minimum Order",
        `Minimum order value is ${formatCurrency(minOrder)}. Current total is ${formatCurrency(subtotal)}.`
      );
      return;
    }

    try {
      setPlacingOrder(true);

      // 1. Verify delivery radius with store
      const rangeCheck = await addressApi.checkDelivery(
        selectedAddress.latitude,
        selectedAddress.longitude
      );
      if (!rangeCheck.deliverable) {
        throw new Error(
          `This address is ${rangeCheck.distanceKm} km away. Store delivery radius is ${rangeCheck.radiusKm} km.`
        );
      }

      // 2. Place order on backend
      const placedOrder = await orderApi.placeOrder(
        selectedAddress.id,
        paymentMethod,
        appliedCoupon?.valid ? appliedCoupon.code : undefined
      );

      // Refresh cart state since items are ordered
      await refreshCart();

      if (paymentMethod === "COD") {
        Alert.alert(
          "🎉 Order Placed!",
          `Your order #${placedOrder.id} has been placed successfully for Cash on Delivery.`,
          [
            {
              text: "Track Order",
              onPress: () =>
                navigation.replace("OrderDetails", { orderId: placedOrder.id }),
            },
          ]
        );
      } else {
        // ONLINE payment: request Razorpay session from backend
        const session = await paymentApi.createPayment(placedOrder.id);
        setActivePayment({ order: placedOrder, session });
      }
    } catch (e: any) {
      Alert.alert("Order Placement Failed", e.message || "Could not complete order.");
    } finally {
      setPlacingOrder(false);
    }
  };

  // Razorpay Checkout HTML embed for WebView
  const razorpayHtml = activePayment
    ? `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
      body { display:flex; align-items:center; justify-content:center; height:100vh; margin:0; font-family:sans-serif; background:#f8fafc; }
      .loading { text-align:center; color:#1769E0; font-weight:bold; }
    </style>
  </head>
  <body>
    <div class="loading">Connecting to Secure Payment Gateway...</div>
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    <script>
      const options = {
        key: ${JSON.stringify(activePayment.session.keyId)},
        amount: ${JSON.stringify(activePayment.session.amount)},
        currency: ${JSON.stringify(activePayment.session.currency)},
        name: "DRC Krishna Gen Store",
        description: "Grocery Order #${activePayment.order.id}",
        order_id: ${JSON.stringify(activePayment.session.razorpayOrderId)},
        handler: function(response) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            status: "success",
            data: response
          }));
        },
        modal: {
          ondismiss: function() {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              status: "dismissed"
            }));
          }
        },
        theme: {
          color: "#1769E0"
        }
      };
      const rzp = new Razorpay(options);
      rzp.open();
    </script>
  </body>
</html>`
    : "";

  const handleWebViewMessage = async (event: any) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);

      if (msg.status === "dismissed") {
        const orderId = activePayment?.order.id;
        setActivePayment(null);
        Alert.alert(
          "Payment Cancelled",
          "Payment was not completed. You can retry paying from your Orders tab.",
          [
            {
              text: "View Order",
              onPress: () => {
                if (orderId) {
                  navigation.replace("OrderDetails", { orderId });
                }
              },
            },
          ]
        );
        return;
      }

      if (msg.status === "success" && activePayment) {
        const orderId = activePayment.order.id;
        const result = msg.data;

        // Verify payment cryptographically on backend
        const verifiedOrder = await paymentApi.verifyPayment(orderId, result);
        setActivePayment(null);

        Alert.alert(
          "Payment Successful!",
          `Your order #${verifiedOrder.id} is confirmed and being prepared!`,
          [
            {
              text: "Track Order",
              onPress: () =>
                navigation.replace("OrderDetails", { orderId: verifiedOrder.id }),
            },
          ]
        );
      }
    } catch (e: any) {
      setActivePayment(null);
      Alert.alert("Verification Error", e.message || "Failed to verify payment with store.");
    }
  };

  if (loading) {
    return <LoadingState message="Preparing checkout..." />;
  }

  return (
    <View style={styles.container}>
      <Header
        title="Checkout"
        subtitle="Confirm delivery and payment"
        leftAction={{
          icon: "←",
          onPress: () => navigation.goBack(),
        }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 120 },
        ]}
      >
        {/* Delivery Address Section */}
        <View style={styles.section}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>📍 Delivery Address</Text>
            <TouchableOpacity onPress={() => navigation.navigate("Addresses")}>
              <Text style={styles.linkText}>+ Manage</Text>
            </TouchableOpacity>
          </View>

          {addresses.length === 0 ? (
            <TouchableOpacity
              style={styles.addAddressBox}
              onPress={() => navigation.navigate("Addresses")}
            >
              <Text style={styles.addAddressIcon}>➕</Text>
              <Text style={styles.addAddressTitle}>No Address Saved</Text>
              <Text style={styles.addAddressSub}>
                Tap here to add a delivery address
              </Text>
            </TouchableOpacity>
          ) : (
            addresses.map((addr) => {
              const isSelected = selectedAddress?.id === addr.id;

              return (
                <TouchableOpacity
                  key={addr.id}
                  style={[styles.addressItem, isSelected && styles.addressItemSelected]}
                  onPress={() => setSelectedAddress(addr)}
                  activeOpacity={0.8}
                >
                  <View style={styles.radio}>
                    {isSelected && <View style={styles.radioInner} />}
                  </View>
                  <View style={styles.addressInfo}>
                    <Text style={styles.addrName}>{addr.fullName}</Text>
                    <Text style={styles.addrPhone}>📞 {addr.phone}</Text>
                    <Text style={styles.addrText}>
                      {addr.line1}
                      {addr.line2 ? `, ${addr.line2}` : ""}, {addr.city} - {addr.pincode}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        {/* Payment Method Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💳 Payment Method</Text>

          <View style={styles.paymentMethods}>
            <TouchableOpacity
              style={[
                styles.methodCard,
                paymentMethod === "COD" && styles.methodCardSelected,
              ]}
              onPress={() => setPaymentMethod("COD")}
              activeOpacity={0.8}
            >
              <Text style={styles.methodIcon}>💵</Text>
              <Text style={styles.methodName}>Cash on Delivery</Text>
              <Text style={styles.methodSub}>Pay cash at your doorstep</Text>
              {paymentMethod === "COD" && <Text style={styles.checkedCheck}>✓</Text>}
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.methodCard,
                paymentMethod === "ONLINE" && styles.methodCardSelected,
              ]}
              onPress={() => setPaymentMethod("ONLINE")}
              activeOpacity={0.8}
            >
              <Text style={styles.methodIcon}>💳</Text>
              <Text style={styles.methodName}>Online Payment</Text>
              <Text style={styles.methodSub}>UPI, Cards, NetBanking (Razorpay)</Text>
              {paymentMethod === "ONLINE" && <Text style={styles.checkedCheck}>✓</Text>}
            </TouchableOpacity>
          </View>
        </View>

        {/* Promo Coupons */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎟️ Promo Coupons & Offers</Text>
          <View style={styles.itemsCard}>
            <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
              <TextInput
                value={couponInput}
                onChangeText={(t) => setCouponInput(t.toUpperCase())}
                placeholder="Enter code (e.g. FRESH10)"
                editable={!appliedCoupon?.valid}
                style={{
                  flex: 1,
                  borderWidth: 1,
                  borderColor: "#E2E8F0",
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  fontWeight: "700",
                  color: "#0F172A",
                  backgroundColor: "#F8FAFC",
                }}
              />
              {appliedCoupon?.valid ? (
                <TouchableOpacity
                  onPress={() => {
                    setAppliedCoupon(null);
                    setCouponInput("");
                    setCouponFeedback(null);
                  }}
                  style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: "#FEE2E2" }}
                >
                  <Text style={{ color: "#DC2626", fontWeight: "700" }}>Remove</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => handleApplyCoupon()}
                  disabled={applyingCoupon || !couponInput.trim()}
                  style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, backgroundColor: "#14245C" }}
                >
                  <Text style={{ color: "#FFFFFF", fontWeight: "700" }}>
                    {applyingCoupon ? "..." : "Apply"}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
            {couponFeedback ? (
              <Text
                style={{
                  marginTop: 8,
                  fontSize: 12,
                  fontWeight: "600",
                  color: appliedCoupon?.valid ? "#0D9488" : "#DC2626",
                }}
              >
                {couponFeedback}
              </Text>
            ) : null}
            {activeCoupons.length > 0 && !appliedCoupon?.valid && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                {activeCoupons.slice(0, 4).map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => handleApplyCoupon(c.code)}
                    style={{
                      marginRight: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderStyle: "dashed",
                      borderColor: "#14245C",
                      backgroundColor: "#EEF2FF",
                    }}
                  >
                    <Text style={{ fontSize: 12, fontWeight: "800", color: "#14245C" }}>
                      {c.code} · {c.discountType === "PERCENTAGE" ? `${c.discountValue}% OFF` : `${formatCurrency(c.discountValue)} OFF`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>
        </View>

        {/* Order Items Preview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🛒 Order Summary ({items.length} items)</Text>
          <View style={styles.itemsCard}>
            {items.map((i) => (
              <View key={i.itemId} style={styles.itemRow}>
                <Text style={styles.itemQuantity}>{i.quantity}x</Text>
                <Text style={styles.itemTitle} numberOfLines={1}>
                  {i.name}
                </Text>
                <Text style={styles.itemTotal}>{formatCurrency(i.lineTotal)}</Text>
              </View>
            ))}

            <View style={styles.divider} />

            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>{formatCurrency(subtotal)}</Text>
            </View>
            {discount > 0 && (
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: "#0D9488", fontWeight: "700" }]}>
                  Coupon ({appliedCoupon?.code})
                </Text>
                <Text style={[styles.summaryValue, { color: "#0D9488", fontWeight: "700" }]}>
                  -{formatCurrency(discount)}
                </Text>
              </View>
            )}
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Delivery Fee</Text>
              <Text
                style={[
                  styles.summaryValue,
                  isFreeDelivery && styles.freeDeliveryText,
                ]}
              >
                {isFreeDelivery ? "FREE" : formatCurrency(deliveryFee)}
              </Text>
            </View>
            <View style={[styles.summaryRow, styles.grandTotalRow]}>
              <Text style={styles.grandTotalLabel}>Grand Total</Text>
              <Text style={styles.grandTotalValue}>{formatCurrency(grandTotal)}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Bar */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <View>
          <Text style={styles.bottomLabel}>Amount Payable</Text>
          <Text style={styles.bottomTotal}>{formatCurrency(grandTotal)}</Text>
        </View>

        <Button
          title={
            placingOrder
              ? "Processing..."
              : paymentMethod === "COD"
              ? "Place COD Order"
              : "Pay Now With Razorpay"
          }
          onPress={handlePlaceOrder}
          isLoading={placingOrder}
          size="large"
          style={styles.placeBtn}
        />
      </View>

      {/* Razorpay Gateway Modal */}
      {activePayment && (
        <Modal visible transparent animationType="slide">
          <View style={styles.webViewModal}>
            <View style={styles.webViewHeader}>
              <Text style={styles.webViewTitle}>Razorpay Secure Checkout</Text>
              <TouchableOpacity
                onPress={() => {
                  const orderId = activePayment.order.id;
                  setActivePayment(null);
                  navigation.replace("OrderDetails", { orderId });
                }}
              >
                <Text style={styles.webViewClose}>✕</Text>
              </TouchableOpacity>
            </View>
            <WebView
              source={{ html: razorpayHtml }}
              javaScriptEnabled
              onMessage={handleWebViewMessage}
              originWhitelist={["*"]}
            />
          </View>
        </Modal>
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
  section: {
    marginBottom: 20,
  },
  sectionHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 8,
  },
  linkText: {
    fontSize: 13,
    color: "#1769E0",
    fontWeight: "700",
  },
  addressItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
  },
  addressItemSelected: {
    borderColor: "#1769E0",
    backgroundColor: "#EFF6FF",
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#1769E0",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
    marginTop: 2,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#1769E0",
  },
  addressInfo: {
    flex: 1,
  },
  addrName: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  addrPhone: {
    fontSize: 12,
    color: "#475569",
    marginTop: 2,
    fontWeight: "600",
  },
  addrText: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 18,
  },
  addAddressBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 20,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    borderStyle: "dashed",
  },
  addAddressIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  addAddressTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  addAddressSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  paymentMethods: {
    flexDirection: "row",
    gap: 10,
  },
  methodCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    position: "relative",
  },
  methodCardSelected: {
    borderColor: "#1769E0",
    backgroundColor: "#EFF6FF",
  },
  methodIcon: {
    fontSize: 24,
    marginBottom: 8,
  },
  methodName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#0F172A",
  },
  methodSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 4,
  },
  checkedCheck: {
    position: "absolute",
    top: 8,
    right: 8,
    color: "#1769E0",
    fontWeight: "900",
    fontSize: 14,
  },
  itemsCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
  },
  itemQuantity: {
    fontSize: 13,
    fontWeight: "800",
    color: "#1769E0",
    width: 32,
  },
  itemTitle: {
    flex: 1,
    fontSize: 13,
    color: "#334155",
    fontWeight: "500",
  },
  itemTotal: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  divider: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginVertical: 12,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  summaryLabel: {
    fontSize: 13,
    color: "#64748B",
  },
  summaryValue: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  freeDeliveryText: {
    color: "#16A34A",
  },
  grandTotalRow: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderColor: "#F1F5F9",
  },
  grandTotalLabel: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  grandTotalValue: {
    fontSize: 19,
    fontWeight: "900",
    color: "#0F1F35",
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
  bottomLabel: {
    fontSize: 12,
    color: "#64748B",
  },
  bottomTotal: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0F1F35",
  },
  placeBtn: {
    flex: 1.3,
  },
  webViewModal: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    marginTop: 40,
  },
  webViewHeader: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    backgroundColor: "#0F1F35",
  },
  webViewTitle: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  webViewClose: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "900",
  },
});
