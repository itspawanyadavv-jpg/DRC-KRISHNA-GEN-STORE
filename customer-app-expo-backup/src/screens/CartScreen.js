import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Alert,
  ActivityIndicator,
} from "react-native";
import { getCart, updateCartItem, clearCart } from "../api/storeApi";
import { useFocusEffect } from "@react-navigation/native";

export default function CartScreen({ navigation }) {
  const [cart, setCart] = useState({ items: [], total: 0 }),
    [busy, setBusy] = useState(true);
  const load = useCallback(async () => {
    try {
      setCart(await getCart());
    } catch (e) {
      Alert.alert("Cart error", e.message);
    } finally {
      setBusy(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      setBusy(true);
      load();
    }, [load]),
  );
  async function change(item, q) {
    try {
      setCart(await updateCartItem(item.itemId, q));
    } catch (e) {
      Alert.alert("Cart error", e.message);
    }
  }
  if (busy)
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color="#1769E0" />
      </View>
    );
  return (
    <View style={s.bg}>
      <Text style={s.h}>Your Cart</Text>
      {!cart.items?.length ? (
        <View style={s.empty}>
          <Text style={s.big}>🛒</Text>
          <Text style={s.emptyH}>Your cart is empty</Text>
          <Text style={s.muted}>Add groceries from the Home tab.</Text>
        </View>
      ) : (
        <>
          <FlatList
            data={cart.items}
            keyExtractor={(x) => String(x.itemId)}
            contentContainerStyle={{ padding: 16 }}
            renderItem={({ item }) => (
              <View style={s.row}>
                <View style={{ flex: 1 }}>
                  <Text style={s.name}>{item.name}</Text>
                  <Text style={s.price}>
                    ₹{Number(item.price).toLocaleString("en-IN")} ×{" "}
                    {item.quantity}
                  </Text>
                </View>
                <View style={s.qty}>
                  <TouchableOpacity
                    onPress={() => change(item, item.quantity - 1)}
                  >
                    <Text style={s.q}>−</Text>
                  </TouchableOpacity>
                  <Text style={s.num}>{item.quantity}</Text>
                  <TouchableOpacity
                    onPress={() => change(item, item.quantity + 1)}
                  >
                    <Text style={s.q}>+</Text>
                  </TouchableOpacity>
                </View>
                <Text style={s.line}>
                  ₹{Number(item.lineTotal).toLocaleString("en-IN")}
                </Text>
              </View>
            )}
          />
          <View style={s.bottom}>
            <View>
              <Text style={s.muted}>Total</Text>
              <Text style={s.total}>
                ₹{Number(cart.total || 0).toLocaleString("en-IN")}
              </Text>
            </View>
            <TouchableOpacity
              style={s.checkout}
              onPress={() => navigation.navigate("Checkout")}
            >
              <Text style={s.bt}>Checkout →</Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );
}
const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: "#F5F7FA" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  h: {
    fontSize: 28,
    fontWeight: "900",
    color: "#101828",
    padding: 20,
    paddingTop: 55,
    backgroundColor: "#fff",
  },
  empty: { flex: 1, alignItems: "center", justifyContent: "center" },
  big: { fontSize: 55 },
  emptyH: { fontSize: 21, fontWeight: "800", marginTop: 15 },
  muted: { color: "#667085" },
  row: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 15,
    marginBottom: 10,
  },
  name: { fontSize: 16, fontWeight: "800" },
  price: { color: "#667085", marginTop: 4 },
  qty: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  q: { fontSize: 23, fontWeight: "800", paddingHorizontal: 12 },
  num: { fontWeight: "800", fontSize: 16 },
  line: { position: "absolute", right: 14, top: 17, fontWeight: "900" },
  bottom: {
    backgroundColor: "#fff",
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderColor: "#E4E7EC",
  },
  total: { fontSize: 22, fontWeight: "900", marginTop: 2 },
  checkout: {
    backgroundColor: "#1769E0",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 12,
  },
  bt: { color: "#fff", fontWeight: "900" },
});
