import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  RefreshControl,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { CustomerStackParamList } from "../../navigation/types";
import { productApi } from "../../api/productApi";
import { categoryApi } from "../../api/categoryApi";
import { Product, Category } from "../../types";
import { useCart } from "../../context/CartContext";
import { Header } from "../../components/Header";
import { SearchBar } from "../../components/SearchBar";
import { CategoryChip } from "../../components/CategoryChip";
import { ProductCard } from "../../components/ProductCard";
import { LoadingState } from "../../components/LoadingState";
import { EmptyState } from "../../components/EmptyState";

type Props = NativeStackScreenProps<CustomerStackParamList, "Search">;

export const SearchScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { cart, addToCart, updateQuantity } = useCart();

  const [query, setQuery] = useState(route.params?.query || "");
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(
    route.params?.categoryId
  );
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const searchProducts = useCallback(async () => {
    try {
      const [res, cats] = await Promise.all([
        productApi.getProducts({
          q: query.trim() || undefined,
          categoryId: selectedCategory,
          size: 50,
        }),
        categoryApi.getCategories(),
      ]);
      setProducts(res.content || []);
      setCategories(cats || []);
    } catch (e: any) {
      console.warn("Search error:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [query, selectedCategory]);

  useEffect(() => {
    searchProducts();
  }, [searchProducts]);

  const getCartQuantity = (productId: number) => {
    const item = cart?.items?.find((i) => i.productId === productId);
    return item ? item.quantity : 0;
  };

  const handleAddToCart = async (product: Product) => {
    try {
      await addToCart(product.id, 1);
    } catch (e: any) {
      Alert.alert("Unable to add to cart", e.message || "Failed to add item.");
    }
  };

  const handleIncrement = async (product: Product) => {
    const item = cart?.items?.find((i) => i.productId === product.id);
    if (item) {
      try {
        await updateQuantity(item.itemId, item.quantity + 1);
      } catch (e: any) {
        Alert.alert("Quantity Error", e.message);
      }
    }
  };

  const handleDecrement = async (product: Product) => {
    const item = cart?.items?.find((i) => i.productId === product.id);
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
      <Header
        title="Search Products"
        leftAction={{
          icon: "←",
          onPress: () => navigation.goBack(),
        }}
        rightAction={{
          icon: "🛒",
          onPress: () => navigation.navigate("MainTabs" as any, { screen: "CartTab" }),
        }}
      />

      <View style={styles.searchBarWrapper}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          onSubmit={searchProducts}
          onClear={() => setQuery("")}
          placeholder="Search items by name..."
        />
      </View>

      <View style={styles.categoriesWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          <CategoryChip
            label="All Categories"
            isSelected={selectedCategory === undefined}
            onPress={() => setSelectedCategory(undefined)}
          />
          {categories.map((c) => (
            <CategoryChip
              key={c.id}
              label={c.name}
              isSelected={selectedCategory === c.id}
              onPress={() => setSelectedCategory(c.id)}
            />
          ))}
        </ScrollView>
      </View>

      {loading ? (
        <LoadingState message="Searching items..." />
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          columnWrapperStyle={styles.rowWrapper}
          contentContainerStyle={[
            styles.listContainer,
            { paddingBottom: insets.bottom + 40 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                searchProducts();
              }}
              colors={["#1769E0"]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="🔎"
              title="No Matching Items"
              message={`No products found matching "${query}". Try searching for another item.`}
              actionLabel="Clear Search"
              onAction={() => {
                setQuery("");
                setSelectedCategory(undefined);
              }}
            />
          }
          renderItem={({ item }) => (
            <ProductCard
              product={item}
              quantityInCart={getCartQuantity(item.id)}
              onPress={() => navigation.navigate("ProductDetails", { product: item })}
              onAddToCart={() => handleAddToCart(item)}
              onIncrement={() => handleIncrement(item)}
              onDecrement={() => handleDecrement(item)}
            />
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
  searchBarWrapper: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  categoriesWrapper: {
    paddingVertical: 12,
  },
  categoryScroll: {
    paddingHorizontal: 16,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  rowWrapper: {
    justifyContent: "space-between",
  },
});
