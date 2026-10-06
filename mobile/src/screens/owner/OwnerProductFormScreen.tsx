import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import { OwnerStackParamList } from "../../navigation/types";
import { productApi } from "../../api/productApi";
import { categoryApi } from "../../api/categoryApi";
import { uploadImage } from "../../api/mediaApi";
import { resolveMediaUrl } from "../../api/client";
import { Category, ProductInput } from "../../types";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";

type Props = NativeStackScreenProps<OwnerStackParamList, "OwnerProductForm">;

export const OwnerProductFormScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const existingProduct = route.params?.product;
  const isEditing = !!existingProduct;

  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState(existingProduct?.name || "");
  const [description, setDescription] = useState(existingProduct?.description || "");
  const [price, setPrice] = useState(existingProduct ? String(existingProduct.price) : "");
  const [stock, setStock] = useState(existingProduct ? String(existingProduct.stock) : "20");
  const [imageUrl, setImageUrl] = useState(existingProduct?.imageUrl || "");
  const [categoryId, setCategoryId] = useState<number | undefined>(
    existingProduct?.categoryId || undefined
  );

  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  useEffect(() => {
    categoryApi.getCategories().then(setCategories).catch(() => {});
  }, []);

  const handlePickImage = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Permission Required",
          "Please grant photo gallery access to upload product pictures."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const localUri = result.assets[0].uri;
      setUploadingImage(true);

      const serverUrl = await uploadImage(localUri);
      setImageUrl(serverUrl);
      Alert.alert("Success", "Product image uploaded successfully!");
    } catch (e: any) {
      Alert.alert("Image Upload Failed", e.message || "Could not upload image.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Validation", "Please enter product name.");
      return;
    }
    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice <= 0) {
      Alert.alert("Validation", "Please enter a valid product price.");
      return;
    }
    const numStock = parseInt(stock, 10);
    if (isNaN(numStock) || numStock < 0) {
      Alert.alert("Validation", "Please enter a valid stock quantity (0 or greater).");
      return;
    }

    const payload: ProductInput = {
      name: name.trim(),
      description: description.trim() || undefined,
      price: numPrice,
      stock: numStock,
      imageUrl: imageUrl.trim() || undefined,
      categoryId: categoryId || undefined,
    };

    try {
      setSaving(true);
      if (isEditing) {
        await productApi.updateProduct(existingProduct.id, payload);
        Alert.alert("Product Updated", `"${payload.name}" updated successfully.`, [
          { text: "OK", onPress: () => navigation.goBack() },
        ]);
      } else {
        await productApi.createProduct(payload);
        Alert.alert("Product Created", `"${payload.name}" added to catalog.`, [
          { text: "OK", onPress: () => navigation.goBack() },
        ]);
      }
    } catch (e: any) {
      Alert.alert("Save Error", e.message || "Failed to save product.");
    } finally {
      setSaving(false);
    }
  };

  const previewUri = resolveMediaUrl(imageUrl);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Header
        title={isEditing ? "Edit Product" : "Add New Product"}
        subtitle="Catalog & inventory management"
        leftAction={{ icon: "←", onPress: () => navigation.goBack() }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 40 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          {/* Image Picker Section */}
          <Text style={styles.sectionLabel}>Product Photo</Text>
          <View style={styles.imagePickerCard}>
            {previewUri ? (
              <Image source={{ uri: previewUri }} style={styles.previewImage} />
            ) : (
              <View style={styles.placeholderBox}>
                <Text style={styles.placeholderIcon}>📸</Text>
                <Text style={styles.placeholderText}>No photo selected</Text>
              </View>
            )}

            <Button
              title={uploadingImage ? "Uploading Photo..." : "📷 Choose from Gallery"}
              variant="secondary"
              size="medium"
              onPress={handlePickImage}
              isLoading={uploadingImage}
              style={styles.uploadBtn}
            />

            {imageUrl ? (
              <TouchableOpacity onPress={() => setImageUrl("")} style={styles.removeImgBtn}>
                <Text style={styles.removeImgText}>Remove Photo</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Form Fields */}
          <Input
            label="Product Name *"
            placeholder="e.g. Aashirvaad Shudh Chakki Atta 5kg"
            value={name}
            onChangeText={setName}
          />

          <Input
            label="Description"
            placeholder="Key ingredients, freshness guarantee, weight..."
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            style={styles.textArea}
          />

          <View style={styles.row}>
            <Input
              label="Price (₹) *"
              placeholder="150"
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
              containerStyle={styles.halfCol}
            />
            <Input
              label="Current Stock *"
              placeholder="50"
              value={stock}
              onChangeText={setStock}
              keyboardType="number-pad"
              containerStyle={styles.halfCol}
            />
          </View>

          {/* Category Selector */}
          <Text style={styles.sectionLabel}>Category / Store Aisle</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            {categories.map((c) => {
              const isSelected = categoryId === c.id;

              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.categoryChip, isSelected && styles.categoryChipSelected]}
                  onPress={() => setCategoryId(c.id)}
                >
                  <Text
                    style={[styles.categoryChipText, isSelected && styles.categoryChipTextSelected]}
                  >
                    {c.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Button
            title={saving ? "Saving Product..." : isEditing ? "Update Product" : "Publish to Store"}
            onPress={handleSave}
            isLoading={saving}
            size="large"
            style={styles.saveBtn}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 8,
  },
  imagePickerCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  previewImage: {
    width: 140,
    height: 140,
    borderRadius: 14,
    marginBottom: 12,
  },
  placeholderBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 18,
  },
  placeholderIcon: {
    fontSize: 40,
    marginBottom: 6,
  },
  placeholderText: {
    fontSize: 13,
    color: "#94A3B8",
    fontWeight: "600",
  },
  uploadBtn: {
    minWidth: 200,
  },
  removeImgBtn: {
    marginTop: 8,
  },
  removeImgText: {
    color: "#DC2626",
    fontSize: 12,
    fontWeight: "700",
  },
  textArea: {
    height: 72,
    textAlignVertical: "top",
    paddingTop: 10,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfCol: {
    flex: 1,
  },
  categoryScroll: {
    marginBottom: 20,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginRight: 8,
  },
  categoryChipSelected: {
    backgroundColor: "#1769E0",
    borderColor: "#1769E0",
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  categoryChipTextSelected: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
  saveBtn: {
    marginTop: 10,
  },
});
