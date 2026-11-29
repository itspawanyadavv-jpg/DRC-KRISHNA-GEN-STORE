import React from "react";
import { View, Text, StyleSheet, Image, TouchableOpacity } from "react-native";
import { Product } from "../types";
import { resolveMediaUrl } from "../api/client";
import { formatCurrency } from "../utils/formatters";

interface ProductCardProps {
  product: Product;
  quantityInCart?: number;
  onPress?: () => void;
  onAddToCart?: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  quantityInCart = 0,
  onPress,
  onAddToCart,
  onIncrement,
  onDecrement,
}) => {
  const mediaUrl = resolveMediaUrl(product.imageUrl);
  const discount =
    product.discountPercent ??
    (product.mrp && product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0);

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
        {!product.inStock && (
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

        <View style={styles.pricingRow}>
          <View style={{ flexDirection: "row", alignItems: "baseline", gap: 6 }}>
            <Text style={styles.price}>{formatCurrency(product.price)}</Text>
            {product.mrp && product.mrp > product.price ? (
              <Text style={styles.mrp}>{formatCurrency(product.mrp)}</Text>
            ) : null}
          </View>
          {product.inStock && (
            <Text style={styles.stock}>
              {product.stock <= 5 ? `Only ${product.stock} left` : "In stock"}
            </Text>
          )}
        </View>

        {product.inStock ? (
          quantityInCart > 0 ? (
            <View style={styles.quantityContainer}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={onDecrement}
                activeOpacity={0.7}
              >
                <Text style={styles.qtyBtnText}>−</Text>
              </TouchableOpacity>
              <Text style={styles.qtyValue}>{quantityInCart}</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={onIncrement}
                activeOpacity={0.7}
                disabled={quantityInCart >= product.stock}
              >
                <Text
                  style={[
                    styles.qtyBtnText,
                    quantityInCart >= product.stock && styles.qtyBtnDisabled,
                  ]}
                >
                  +
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={onAddToCart}
              activeOpacity={0.8}
            >
              <Text style={styles.addBtnText}>+ Add to Cart</Text>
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
  placeholderImage: {
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderEmoji: {
    fontSize: 40,
  },
  outOfStockBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(220, 38, 38, 0.9)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  outOfStockText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  details: {
    marginTop: 10,
  },
  category: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  name: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 2,
    minHeight: 38,
    lineHeight: 19,
  },
  pricingRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginTop: 6,
    marginBottom: 8,
  },
  price: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0B163D",
  },
  mrp: {
    fontSize: 11,
    color: "#94A3B8",
    textDecorationLine: "line-through",
  },
  discountBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    zIndex: 2,
    backgroundColor: "#F59E0B",
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  discountText: {
    color: "#0B163D",
    fontSize: 10,
    fontWeight: "800",
  },
  stock: {
    fontSize: 11,
    color: "#0D9488",
    fontWeight: "600",
  },
  addBtn: {
    backgroundColor: "#14245C",
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  disabledBtn: {
    backgroundColor: "#E2E8F0",
  },
  disabledBtnText: {
    color: "#94A3B8",
    fontSize: 12,
    fontWeight: "600",
  },
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#EEF2FF",
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#C7D2FE",
  },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: "#14245C",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyBtnText: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    lineHeight: 20,
  },
  qtyBtnDisabled: {
    opacity: 0.5,
  },
  qtyValue: {
    fontSize: 14,
    fontWeight: "800",
    color: "#14245C",
  },
});
