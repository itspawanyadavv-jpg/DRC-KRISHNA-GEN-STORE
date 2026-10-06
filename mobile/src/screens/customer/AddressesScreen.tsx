import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { addressApi } from "../../api/addressApi";
import { Address, AddressInput, DeliveryCheck } from "../../types";
import { Header } from "../../components/Header";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { EmptyState } from "../../components/EmptyState";
import { LoadingState } from "../../components/LoadingState";

export const AddressesScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [city, setCity] = useState("New Delhi");
  const [pincode, setPincode] = useState("110001");
  const [latitude, setLatitude] = useState("28.6139");
  const [longitude, setLongitude] = useState("77.2090");
  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryCheck | null>(null);

  async function loadAddresses() {
    try {
      const data = await addressApi.getAddresses();
      setAddresses(data || []);
    } catch (e: any) {
      Alert.alert("Addresses", e.message || "Failed to load addresses.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadAddresses();
  }, []);

  function openAddModal() {
    setEditingId(null);
    setFullName("");
    setPhone("");
    setLine1("");
    setLine2("");
    setCity("New Delhi");
    setPincode("110001");
    setLatitude("28.6139");
    setLongitude("77.2090");
    setDeliveryStatus(null);
    setModalVisible(true);
  }

  function openEditModal(addr: Address) {
    setEditingId(addr.id);
    setFullName(addr.fullName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLine2(addr.line2 || "");
    setCity(addr.city);
    setPincode(addr.pincode);
    setLatitude(String(addr.latitude));
    setLongitude(String(addr.longitude));
    setDeliveryStatus(null);
    setModalVisible(true);
  }

  async function checkDeliveryRange() {
    const lat = parseFloat(latitude);
    const lng = parseFloat(longitude);
    if (isNaN(lat) || isNaN(lng)) {
      Alert.alert("Coordinates", "Please enter valid numeric latitude and longitude.");
      return;
    }
    try {
      const res = await addressApi.checkDelivery(lat, lng);
      setDeliveryStatus(res);
      if (!res.deliverable) {
        Alert.alert(
          "Outside Delivery Zone",
          `This address is ${res.distanceKm} km away. Store maximum delivery radius is ${res.radiusKm} km.`
        );
      } else {
        Alert.alert(
          "Address Deliverable!",
          `Address is within store radius (${res.distanceKm} km away).`
        );
      }
    } catch (e: any) {
      Alert.alert("Check Failed", e.message);
    }
  }

  async function handleSaveAddress() {
    if (!fullName.trim() || !phone.trim() || !line1.trim() || !city.trim() || !pincode.trim()) {
      Alert.alert("Missing Fields", "Please fill in all required address fields.");
      return;
    }

    const lat = parseFloat(latitude) || 28.6139;
    const lng = parseFloat(longitude) || 77.2090;

    const payload: AddressInput = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      line1: line1.trim(),
      line2: line2.trim() || undefined,
      city: city.trim(),
      pincode: pincode.trim(),
      latitude: lat,
      longitude: lng,
    };

    try {
      setSaving(true);
      if (editingId) {
        await addressApi.updateAddress(editingId, payload);
      } else {
        await addressApi.addAddress(payload);
      }
      setModalVisible(false);
      loadAddresses();
    } catch (e: any) {
      Alert.alert("Save Failed", e.message || "Could not save address.");
    } finally {
      setSaving(false);
    }
  }

  function handleDeleteAddress(id: number, name: string) {
    Alert.alert("Delete Address", `Are you sure you want to delete address for "${name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await addressApi.deleteAddress(id);
            loadAddresses();
          } catch (e: any) {
            Alert.alert("Delete Failed", e.message);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <Header
        title="Delivery Addresses"
        subtitle="Manage your home & office addresses"
        leftAction={{
          icon: "←",
          onPress: () => navigation.goBack(),
        }}
        rightAction={{
          label: "+ Add",
          onPress: openAddModal,
        }}
      />

      {loading ? (
        <LoadingState message="Loading your addresses..." />
      ) : (
        <FlatList
          data={addresses}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: insets.bottom + 80 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadAddresses();
              }}
              colors={["#1769E0"]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="📍"
              title="No Addresses Saved"
              message="Add your delivery address so we can bring fresh groceries directly to your doorstep."
              actionLabel="+ Add New Address"
              onAction={openAddModal}
            />
          }
          renderItem={({ item }) => (
            <View style={styles.addressCard}>
              <View style={styles.cardHeader}>
                <View style={styles.nameRow}>
                  <Text style={styles.cardName}>{item.fullName}</Text>
                  <View style={styles.phoneBadge}>
                    <Text style={styles.phoneText}>📞 {item.phone}</Text>
                  </View>
                </View>
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => openEditModal(item)}
                  >
                    <Text style={styles.editText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.actionBtn}
                    onPress={() => handleDeleteAddress(item.id, item.fullName)}
                  >
                    <Text style={styles.deleteText}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.cardAddress}>
                {item.line1}
                {item.line2 ? `, ${item.line2}` : ""}
              </Text>
              <Text style={styles.cardCity}>
                {item.city} - {item.pincode}
              </Text>
              <Text style={styles.coords}>
                Location: {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
              </Text>
            </View>
          )}
        />
      )}

      {/* Add / Edit Address Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Address" : "Add Delivery Address"}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Text style={styles.closeBtn}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Input
                label="Full Recipient Name"
                placeholder="Rahul Sharma"
                value={fullName}
                onChangeText={setFullName}
              />

              <Input
                label="Phone Number"
                placeholder="9876543210"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />

              <Input
                label="Flat / House / Building"
                placeholder="House #12, Block B, Street 4"
                value={line1}
                onChangeText={setLine1}
              />

              <Input
                label="Area / Landmark (Optional)"
                placeholder="Near Main Market"
                value={line2}
                onChangeText={setLine2}
              />

              <View style={styles.row}>
                <Input
                  label="City"
                  value={city}
                  onChangeText={setCity}
                  containerStyle={styles.halfCol}
                />
                <Input
                  label="Pincode"
                  value={pincode}
                  onChangeText={setPincode}
                  keyboardType="numeric"
                  containerStyle={styles.halfCol}
                />
              </View>

              <View style={styles.coordsBox}>
                <Text style={styles.coordsLabel}>Delivery Coordinates (Store Geofence)</Text>
                <View style={styles.row}>
                  <Input
                    label="Latitude"
                    value={latitude}
                    onChangeText={setLatitude}
                    keyboardType="numeric"
                    containerStyle={styles.halfCol}
                  />
                  <Input
                    label="Longitude"
                    value={longitude}
                    onChangeText={setLongitude}
                    keyboardType="numeric"
                    containerStyle={styles.halfCol}
                  />
                </View>
                <TouchableOpacity
                  style={styles.checkBtn}
                  onPress={checkDeliveryRange}
                >
                  <Text style={styles.checkBtnText}>
                    Verify Store Deliverability Range
                  </Text>
                </TouchableOpacity>

                {deliveryStatus && (
                  <View
                    style={[
                      styles.rangeResult,
                      deliveryStatus.deliverable
                        ? styles.rangeResultSuccess
                        : styles.rangeResultError,
                    ]}
                  >
                    <Text
                      style={[
                        styles.rangeResultText,
                        deliveryStatus.deliverable
                          ? styles.rangeResultTextSuccess
                          : styles.rangeResultTextError,
                      ]}
                    >
                      {deliveryStatus.deliverable
                        ? `✓ Within delivery radius (${deliveryStatus.distanceKm} km from store)`
                        : `✕ Outside radius (${deliveryStatus.distanceKm} km away, max is ${deliveryStatus.radiusKm} km)`}
                    </Text>
                  </View>
                )}
              </View>

              <Button
                title={saving ? "Saving..." : editingId ? "Update Address" : "Save Address"}
                onPress={handleSaveAddress}
                isLoading={saving}
                size="large"
                style={styles.saveBtn}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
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
  addressCard: {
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
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  nameRow: {
    flex: 1,
  },
  cardName: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0F172A",
  },
  phoneBadge: {
    marginTop: 3,
  },
  phoneText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
  },
  cardActions: {
    flexDirection: "row",
    gap: 12,
  },
  actionBtn: {
    paddingVertical: 4,
    paddingHorizontal: 6,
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
  cardAddress: {
    fontSize: 14,
    color: "#334155",
    lineHeight: 20,
    marginTop: 4,
  },
  cardCity: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "600",
  },
  coords: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "88%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: "#0F172A",
  },
  closeBtn: {
    fontSize: 20,
    color: "#64748B",
    fontWeight: "700",
    padding: 4,
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfCol: {
    flex: 1,
  },
  coordsBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  coordsLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 8,
  },
  checkBtn: {
    backgroundColor: "#E0E7FF",
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 4,
  },
  checkBtnText: {
    color: "#4338CA",
    fontSize: 12,
    fontWeight: "700",
  },
  rangeResult: {
    marginTop: 8,
    padding: 8,
    borderRadius: 6,
  },
  rangeResultSuccess: {
    backgroundColor: "#DCFCE7",
  },
  rangeResultError: {
    backgroundColor: "#FEE2E2",
  },
  rangeResultText: {
    fontSize: 11,
    fontWeight: "700",
  },
  rangeResultTextSuccess: {
    color: "#166534",
  },
  rangeResultTextError: {
    color: "#991B1B",
  },
  saveBtn: {
    marginTop: 10,
    marginBottom: 10,
  },
});
