import React, { useState } from "react";
import { View, Text, StyleSheet, Image, TouchableOpacity, ScrollView } from "react-native";
import { Product } from "../types";
import { resolveMediaUrl } from "../api/client";
import { formatCurrency } from "../utils/formatters";

interface ProductCardProps {
  product: Product;
  quantityInCart?: number;
  isFavorite?: boolean;
  onPress?: () => void;
  onAddToCart?: (variantId?: number) => void;
  onIncrement?: (variantId?: number) => void;
  onDecrement?: (variantId?: number) => void;
  onToggleFavorite?: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  quantityInCart = 0,
  isFavorite = false,
  onPress,
  onAddToCart,
  onIncrement,
  onDecrement,
  onToggleFavorite,
}) => {
  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState<number | undefined>(
    variants.length > 0 ? variants[0].id : undefined
  );
  const activeVariant = variants.find((v) => v.id === selectedVariantId) ?? variants[0];

  const activePrice = activeVariant ? activeVariant.price : product.price;
  const activeMrp = activeVariant ? activeVariant.mrp : product.mrp;
  const activeInStock = activeVariant ? activeVariant.inStock : product.inStock;
  const activeStock = activeVariant ? activeVariant.stock : product.stock;

  const discount =
    (activeVariant?.discountPercent ?? (activeVariant ? 0 : product.discountPercent)) ||
    (activeMrp && activeMrp > activePrice
      ? Math.round(((activeMrp - activePrice) / activeMrp) * 100)
      : 0);

  const mediaUrl = resolveMediaUrl(product.imageUrl);

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={onPress}
      activeOpacity={0.85}
      disabled={!onPress}
    >
      <View style={styles.imageContainer}>
        {discount > 0 && (
          <View style={styles.discountBadge}>
            <Text style={styles.discountText}>{discount}% OFF</Text>
          </View>
        )}
        {onToggleFavorite && (
          <TouchableOpacity
            style={[styles.favBtn, isFavorite && styles.favBtnActive]}
            onPress={onToggleFavorite}
            activeOpacity={0.75}
          >
            <Text style={{ fontSize: 13 }}>{isFavorite ? "❤️" : "🤍"}</Text>
          </TouchableOpacity>
        )}
        {mediaUrl ? (
          <Image
            source={{ uri: mediaUrl }}
            style={styles.image}
            resizeMode="contain"
          />
        ) : (
          <View style={styles.placeholderImage}>
            <Text style={styles.placeholderEmoji}>🛒</Text>
          </View>
        )}
        {!activeInStock && (
          <View style={styles.outOfStockBadge}>
            <Text style={styles.outOfStockText}>Out of Stock</Text>
          </View>
        )}
      </View>

      <View style={styles.details}>
        {product.categoryName ? (
          <Text style={styles.category} numberOfLines={1}>
            {product.categoryName}
          </Text>
        ) : null}
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>

        {variants.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.variantScroll}>
            {variants.map((v) => {
              const selected = v.id === activeVariant?.id;
              return (
                <TouchableOpacity
                  key={v.id}
                  onPress={() => setSelectedVariantId(v.id)}
                  style={[styles.variantChip, selected && styles.variantChipSelected]}
                >
                  <Text style={[styles.variantChipText, selected && styles.variantChipTextSelected]}>
                    {v.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        <View style={styles.pricingRow}>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 5 }}>
            <Text style={styles.price}>{formatCurrency(activePrice)}</Text>
            {activeMrp && activeMrp > activePrice ? (
              <Text style={styles.mrp}>{formatCurrency(activeMrp)}</Text>
            ) : null}
          </View>
          {activeInStock && (
            <Text style={styles.stock}>
              {activeStock <= 5 ? `Only ${activeStock} left` : "In stock"}
            </Text>
          )}
        </View>

        {activeInStock ? (
          quantityInCart > 0 ? (
            <View style={styles.quantityContainer}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => onDecrement?.(activeVariant?.id)}
                activeOpacity={0.7}
              >
                <Text style={styles.qtyBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.qtyValue}>{quantityInCart}</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => onIncrement?.(activeVariant?.id)}
                activeOpacity={0.7}
                disabled={quantityInCart >= activeStock}
              >
                <Text
                  style={[
                    styles.qtyBtnText,
                    quantityInCart >= activeStock && styles.qtyBtnDisabled,
                  ]}
                >
                  +
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => onAddToCart?.(activeVariant?.id)}
              activeOpacity={0.8}
            >
              <Text style={styles.addBtnText}>+ Add</Text>
            </TouchableOpacity>
          )
        ) : (
          <View style={[styles.addBtn, styles.disabledBtn]}>
            <Text style={styles.disabledBtnText}>Unavailable</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
    width: "48%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  imageContainer: {
    height: 125,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    padding: 6,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  discountBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    zIndex: 2,
    backgroundColor: "#F59E0B",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  discountText: {
    color: "#0B163D",
    fontSize: 10,
    fontWeight: "800",
  },
  favBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    zIndex: 2,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  favBtnActive: {
    borderColor: "#FECACA",
    backgroundColor: "#FEF2F2",
  },
  placeholderImage: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EFF6FF",
  },
  placeholderEmoji: { fontSize: 36 },
  outOfStockBadge: {
    position: "absolute",
    bottom: 6,
    left: 6,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  outOfStockText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  details: { marginTop: 8 },
  category: { fontSize: 11, color: "#64748B", fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.3 },
  name: { fontSize: 14, fontWeight: "700", color: "#0F172A", marginTop: 2, minHeight: 38, lineHeight: 19 },
  variantScroll: { marginTop: 4, marginBottom: 2 },
  variantChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    marginRight: 5,
  },
  variantChipSelected: { borderColor: "#1769E0", backgroundColor: "#EFF6FF" },
  variantChipText: { fontSize: 11, fontWeight: "600", color: "#475569" },
  variantChipTextSelected: { color: "#1769E0", fontWeight: "700" },
  pricingRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 6, marginBottom: 8 },
  price: { fontSize: 16, fontWeight: "800", color: "#0F1F35" },
  mrp: { fontSize: 11, color: "#94A3B8", textDecorationLine: "line-through" },
  stock: { fontSize: 11, color: "#059669", fontWeight: "600" },
  addBtn: { backgroundColor: "#1769E0", borderRadius: 10, paddingVertical: 8, alignItems: "center", justifyContent: "center" },
  addBtnText: { color: "#FFFFFF", fontWeight: "700", fontSize: 13 },
  disabledBtn: { backgroundColor: "#E2E8F0" },
  disabledBtnText: { color: "#94A3B8", fontSize: 12, fontWeight: "600" },
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#EFF6FF",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  qtyBtn: { width: 28, height: 28, borderRadius: 6, backgroundColor: "#1769E0", alignItems: "center", justifyContent: "center" },
  qtyBtnText: { color: "#FFFFFF", fontSize: 18, fontWeight: "700", lineHeight: 20 },
  qtyBtnDisabled: { opacity: 0.5 },
  qtyValue: { fontSize: 14, fontWeight: "800", color: "#1E40AF" },
});
