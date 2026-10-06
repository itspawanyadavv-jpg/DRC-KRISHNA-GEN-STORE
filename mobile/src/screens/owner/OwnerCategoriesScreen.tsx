import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  Alert,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { categoryApi } from "../../api/categoryApi";
import { Category } from "../../types";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { EmptyState } from "../../components/EmptyState";
import { LoadingState } from "../../components/LoadingState";

export const OwnerCategoriesScreen: React.FC = () => {
  const insets = useSafeAreaInsets();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  async function loadCategories() {
    try {
      const data = await categoryApi.getCategories();
      setCategories(data || []);
    } catch (e: any) {
      Alert.alert("Categories Error", e.message || "Failed to load categories.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  const openAdd = () => {
    setEditingId(null);
    setCategoryName("");
    setModalVisible(true);
  };

  const openEdit = (cat: Category) => {
    setEditingId(cat.id);
    setCategoryName(cat.name);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!categoryName.trim()) {
      Alert.alert("Validation", "Please enter category name.");
      return;
    }

    try {
      setSaving(true);
      if (editingId) {
        await categoryApi.updateCategory(editingId, categoryName.trim());
      } else {
        await categoryApi.createCategory(categoryName.trim());
      }
      setModalVisible(false);
      loadCategories();
    } catch (e: any) {
      Alert.alert("Save Failed", e.message || "Could not save category.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (cat: Category) => {
    Alert.alert(
      "Delete Category",
      `Are you sure you want to delete "${cat.name}"? Products in this category may become unassigned.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await categoryApi.deleteCategory(cat.id);
              loadCategories();
            } catch (e: any) {
              Alert.alert("Delete Failed", e.message);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Store Aisles / Categories"
        subtitle="Organize grocery aisles for customers"
        rightAction={{
          label: "+ Add",
          onPress: openAdd,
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
              message="No store categories yet. Create categories like 'Dairy', 'Atta & Rice', 'Snacks' to organize your store."
              actionLabel="+ Create First Category"
              onAction={openAdd}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.iconBox}>
                <Text style={styles.icon}>🏷️</Text>
              </View>
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.idText}>Category ID: #{item.id}</Text>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => openEdit(item)}
                >
                  <Text style={styles.editText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => handleDelete(item)}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      {/* Add / Edit Category Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalDialog}>
            <Text style={styles.modalTitle}>
              {editingId ? "Edit Category" : "New Category"}
            </Text>
            <Input
              label="Category / Aisle Name"
              placeholder="e.g. Spices & Masalas"
              value={categoryName}
              onChangeText={setCategoryName}
            />
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="secondary"
                size="medium"
                onPress={() => setModalVisible(false)}
                style={styles.dialogBtn}
              />
              <Button
                title={saving ? "Saving..." : "Save Category"}
                onPress={handleSave}
                isLoading={saving}
                size="medium"
                style={styles.dialogBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#EFF6FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  icon: {
    fontSize: 20,
  },
  info: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  idText: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  actions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
  },
  editText: {
    color: "#1769E0",
    fontSize: 13,
    fontWeight: "700",
  },
  deleteText: {
    color: "#DC2626",
    fontSize: 13,
    fontWeight: "700",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalDialog: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 22,
    width: "100%",
    maxWidth: 340,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0F172A",
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 8,
  },
  dialogBtn: {
    flex: 1,
  },
});
