import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CustomerStackParamList } from "../../navigation/types";
import { categoryApi } from "../../api/categoryApi";
import { Category } from "../../types";
import { Header } from "../../components/Header";
import { LoadingState } from "../../components/LoadingState";
import { EmptyState } from "../../components/EmptyState";

type NavProp = NativeStackNavigationProp<CustomerStackParamList>;

export const CategoriesScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadCategories() {
    try {
      const data = await categoryApi.getCategories();
      setCategories(data || []);
    } catch (e) {
      console.warn("Failed to load categories:", e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  const getCategoryEmoji = (name: string): string => {
    const n = name.toLowerCase();
    if (n.includes("dairy") || n.includes("milk")) return "🥛";
    if (n.includes("grain") || n.includes("rice") || n.includes("atta") || n.includes("dal")) return "🌾";
    if (n.includes("oil") || n.includes("ghee")) return "🛢️";
    if (n.includes("snack") || n.includes("biscuit") || n.includes("chips")) return "🍪";
    if (n.includes("beverage") || n.includes("tea") || n.includes("coffee") || n.includes("juice")) return "☕";
    if (n.includes("spice") || n.includes("masala")) return "🧂";
    if (n.includes("clean") || n.includes("soap") || n.includes("detergent")) return "🧼";
    if (n.includes("personal") || n.includes("care") || n.includes("shampoo")) return "🧴";
    return "🛒";
  };

  return (
    <View style={styles.container}>
      <Header
        title="Store Categories"
        subtitle="Browse groceries by aisle"
        rightAction={{
          icon: "🔍",
          onPress: () => navigation.navigate("Search"),
        }}
      />

      {loading ? (
        <LoadingState message="Loading categories..." />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 40 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadCategories();
              }}
              colors={["#1769E0"]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="📂"
              title="No Categories"
              message="No product categories have been added yet."
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.categoryCard}
              onPress={() => navigation.navigate("Search", { categoryId: item.id })}
              activeOpacity={0.7}
            >
              <View style={styles.emojiContainer}>
                <Text style={styles.emoji}>{getCategoryEmoji(item.name)}</Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.actionPrompt}>Browse all items in this section</Text>
              </View>
              <Text style={styles.arrow}>→</Text>
            </TouchableOpacity>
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
  list: {
    padding: 16,
  },
  categoryCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  emojiContainer: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  emoji: {
    fontSize: 26,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  actionPrompt: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 3,
  },
  arrow: {
    fontSize: 18,
    color: "#1769E0",
    fontWeight: "800",
    marginLeft: 8,
  },
});
