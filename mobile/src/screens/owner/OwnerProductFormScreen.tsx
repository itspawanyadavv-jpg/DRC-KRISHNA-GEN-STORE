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
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import { OwnerStackParamList } from "../../navigation/types";
import { productApi } from "../../api/productApi";
import { categoryApi } from "../../api/categoryApi";
import { uploadImage } from "../../api/mediaApi";
import { buildProductPayload } from "../../api/mediaUploadHelpers";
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
  const [unit, setUnit] = useState(existingProduct?.unit || "pcs");
  const [imageUrl, setImageUrl] = useState(existingProduct?.imageUrl || "");
  const [localPreviewUri, setLocalPreviewUri] = useState<string | null>(null);
  const [photoDirty, setPhotoDirty] = useState(false);
  const [categoryId, setCategoryId] = useState<number | undefined>(
    existingProduct?.categoryId || undefined
  );

  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    categoryApi.getCategories().then(setCategories).catch(() => {});
  }, []);

  const uploadSelectedAsset = async (asset: ImagePicker.ImagePickerAsset) => {
    const prevPreview = localPreviewUri;
    try {
      setUploadError(null);
      setUploadProgress(0);
      setLocalPreviewUri(asset.uri);
      setUploadingImage(true);

      const serverUrl = await uploadImage(asset.uri, {
        fileName: asset.fileName,
        mimeType: asset.mimeType,
        onProgress: (pct) => setUploadProgress(pct),
      });
      setImageUrl(serverUrl);
      setPhotoDirty(true);
      Alert.alert(
        "Photo Uploaded",
        isEditing
          ? 'Photo uploaded! Tap "Update Product" below to save it.'
          : 'Photo uploaded! Tap "Publish to Store" below to save this product.'
      );
    } catch (e: any) {
      const message = e?.message || "Could not upload image. Please try again.";
      setLocalPreviewUri(prevPreview);
      setUploadError(message);
      Alert.alert("Image Upload Failed", message);
    } finally {
      setUploadingImage(false);
      setUploadProgress(null);
    }
  };

  const handlePickImage = async () => {
    try {
      if (Platform.OS !== "android") {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert(
            "Permission Required",
            "Please grant photo library access to upload product pictures.",
            perm.canAskAgain
              ? undefined
              : [
                  { text: "Cancel", style: "cancel" },
                  { text: "Open Settings", onPress: () => Linking.openSettings() },
                ]
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      await uploadSelectedAsset(result.assets[0]);
    } catch (e: any) {
      Alert.alert("Image Picker Error", e?.message || "Could not open photo gallery.");
    }
  };

  const handleTakePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          "Camera Permission Required",
          "Please allow camera access to take a product photo.",
          perm.canAskAgain
            ? undefined
            : [
                { text: "Cancel", style: "cancel" },
                { text: "Open Settings", onPress: () => Linking.openSettings() },
              ]
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: false,
        quality: 0.85,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      await uploadSelectedAsset(result.assets[0]);
    } catch (e: any) {
      Alert.alert("Camera Error", e?.message || "Could not open camera.");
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

    const payload: ProductInput = buildProductPayload({
      name,
      description,
      price: numPrice,
      stock: numStock,
      unit,
      imageUrl,
      categoryId,
      existingProduct,
    });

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

  const previewUri = localPreviewUri || resolveMediaUrl(imageUrl);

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
              <Image
                source={{ uri: previewUri }}
                style={styles.previewImage}
                onError={() => {
                  if (localPreviewUri) setLocalPreviewUri(null);
                }}
              />
            ) : (
              <View style={styles.placeholderBox}>
                <Text style={styles.placeholderIcon}>📸</Text>
                <Text style={styles.placeholderText}>No photo selected</Text>
              </View>
            )}

            {uploadingImage && (
              <View style={styles.progressContainer}>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${uploadProgress !== null ? uploadProgress : 25}%` },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  {uploadProgress !== null
                    ? `Uploading photo... ${uploadProgress}%`
                    : "Uploading photo..."}
                </Text>
              </View>
            )}

            {uploadError && !uploadingImage ? (
              <View style={styles.uploadErrorBox}>
                <Text style={styles.uploadErrorText}>{uploadError}</Text>
              </View>
            ) : null}

            {photoDirty && !uploadingImage && (
              <View style={styles.unsavedPhotoBadge}>
                <Text style={styles.unsavedPhotoText}>
                  Photo uploaded — tap {isEditing ? '"Update Product"' : '"Publish to Store"'} below to save
                </Text>
              </View>
            )}

            <View style={styles.uploadBtnRow}>
              <Button
                title={
                  uploadingImage
                    ? uploadProgress !== null
                      ? `Uploading ${uploadProgress}%`
                      : "Uploading..."
                    : "📷 Gallery"
                }
                variant="secondary"
                size="medium"
                onPress={handlePickImage}
                isLoading={uploadingImage}
                disabled={uploadingImage || saving}
                style={styles.uploadBtnHalf}
              />
              <Button
                title="📸 Camera"
                variant="secondary"
                size="medium"
                onPress={handleTakePhoto}
                disabled={uploadingImage || saving}
                style={styles.uploadBtnHalf}
              />
            </View>

            {imageUrl || localPreviewUri ? (
              <TouchableOpacity
                onPress={() => {
                  setImageUrl("");
                  setLocalPreviewUri(null);
                  setUploadError(null);
                  setPhotoDirty(isEditing);
                }}
                style={styles.removeImgBtn}
              >
                <Text style={styles.removeImgText}>Remove Photo</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <Input
            label="Image URL (optional — auto-filled when uploading above)"
            placeholder="https://... or /uploads/..."
            value={imageUrl}
            onChangeText={(text) => {
              setLocalPreviewUri(null);
              setUploadError(null);
              setImageUrl(text);
              setPhotoDirty(false);
            }}
            autoCapitalize="none"
          />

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

          <Input
            label="Unit"
            placeholder="e.g. pcs, 1 kg, 500 g, packet"
            value={unit}
            onChangeText={setUnit}
          />

          {/* Category Selector */}
          <Text style={styles.sectionLabel}>Category / Store Aisle</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
            <TouchableOpacity
              style={[styles.categoryChip, categoryId === undefined && styles.categoryChipSelected]}
              onPress={() => setCategoryId(undefined)}
            >
              <Text
                style={[styles.categoryChipText, categoryId === undefined && styles.categoryChipTextSelected]}
              >
                Uncategorized
              </Text>
            </TouchableOpacity>
            {categories.map((c) => {
              const isSelected = categoryId === c.id;

              return (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.categoryChip, isSelected && styles.categoryChipSelected]}
                  onPress={() => setCategoryId(isSelected ? undefined : c.id)}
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
            disabled={uploadingImage || saving}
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
  unsavedPhotoBadge: {
    backgroundColor: "#FEF3C7",
    borderColor: "#F59E0B",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  unsavedPhotoText: {
    color: "#92400E",
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
  },
  progressContainer: {
    width: "100%",
    marginBottom: 10,
    alignItems: "center",
  },
  progressTrack: {
    width: "100%",
    height: 8,
    backgroundColor: "#E2E8F0",
    borderRadius: 999,
    overflow: "hidden",
    marginBottom: 6,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#1769E0",
    borderRadius: 999,
  },
  progressText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1769E0",
  },
  uploadErrorBox: {
    width: "100%",
    backgroundColor: "#FEF2F2",
    borderColor: "#FCA5A5",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 10,
  },
  uploadErrorText: {
    color: "#991B1B",
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  uploadBtnRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  uploadBtnHalf: {
    flex: 1,
  },
  removeImgBtn: {
    marginTop: 10,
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
