import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import { storeApi } from "../../api/storeApi";
import { StoreInfo } from "../../types";
import { Header } from "../../components/Header";
import { ConfirmModal } from "../../components/ConfirmModal";
import { formatCurrency } from "../../utils/formatters";

export const OwnerProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { user, logout, switchMode } = useAuth();

  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [logoutModal, setLogoutModal] = useState(false);

  useEffect(() => {
    storeApi.getStoreInfo().then(setStoreInfo).catch(() => {});
  }, []);

  const handleLogout = async () => {
    try {
      setLogoutModal(false);
      await logout();
    } catch (e: any) {
      Alert.alert("Logout Failed", e.message);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Owner Account & Settings"
        subtitle="Store administration profile"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 40 },
        ]}
      >
        {/* Owner Card */}
        <View style={styles.ownerCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarEmoji}>👑</Text>
          </View>
          <View style={styles.ownerInfo}>
            <Text style={styles.ownerName}>{user?.name || "Store Owner"}</Text>
            <Text style={styles.ownerEmail}>{user?.email || "admin@genstore.local"}</Text>
            <View style={styles.adminBadge}>
              <Text style={styles.adminBadgeText}>Store Administrator</Text>
            </View>
          </View>
        </View>

        {/* Switch to Customer Store View */}
        <TouchableOpacity
          style={styles.switchModeBtn}
          onPress={() => switchMode("CUSTOMER")}
          activeOpacity={0.8}
        >
          <View style={styles.switchModeIconBox}>
            <Text style={styles.switchModeIcon}>🛍️</Text>
          </View>
          <View style={styles.switchModeTextCol}>
            <Text style={styles.switchModeTitle}>Switch to Customer Store</Text>
            <Text style={styles.switchModeSub}>Browse catalog, test cart & place customer orders</Text>
          </View>
          <Text style={styles.switchModeArrow}>→</Text>
        </TouchableOpacity>

        {/* Store Delivery Rules Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeading}>🏪 Store Operational Configuration</Text>
          <Text style={styles.cardSub}>
            Live rules served by Spring Boot backend (/api/store):
          </Text>

          <View style={styles.ruleRow}>
            <Text style={styles.ruleLabel}>Delivery Radius:</Text>
            <Text style={styles.ruleValue}>
              {storeInfo ? `${storeInfo.deliveryRadiusKm} km` : "3.0 km"}
            </Text>
          </View>
          <View style={styles.ruleRow}>
            <Text style={styles.ruleLabel}>Minimum Order Value:</Text>
            <Text style={styles.ruleValue}>
              {formatCurrency(storeInfo?.minOrderValue ?? 100)}
            </Text>
          </View>
          <View style={styles.ruleRow}>
            <Text style={styles.ruleLabel}>Standard Delivery Fee:</Text>
            <Text style={styles.ruleValue}>
              {formatCurrency(storeInfo?.deliveryFee ?? 30)}
            </Text>
          </View>
          <View style={styles.ruleRow}>
            <Text style={styles.ruleLabel}>Free Delivery Above:</Text>
            <Text style={styles.ruleValue}>
              {formatCurrency(storeInfo?.freeDeliveryAbove ?? 500)}
            </Text>
          </View>
        </View>

        {/* Backend & Database Sync Indicator */}
        <View style={styles.card}>
          <Text style={styles.cardHeading}>🔄 Multi-Platform Sync Status</Text>
          <View style={styles.syncRow}>
            <Text style={styles.syncDot}>🟢</Text>
            <View style={styles.syncTextCol}>
              <Text style={styles.syncTitle}>Unified Spring Boot Backend</Text>
              <Text style={styles.syncDesc}>
                Orders, stock levels, and payments are automatically synchronized with the Owner Web Dashboard.
              </Text>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => setLogoutModal(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutIcon}>🚪</Text>
          <Text style={styles.logoutText}>Sign Out of Store Owner Portal</Text>
        </TouchableOpacity>
      </ScrollView>

      <ConfirmModal
        visible={logoutModal}
        title="Sign Out"
        message="Are you sure you want to log out of the store owner dashboard?"
        confirmLabel="Sign Out"
        isDestructive
        onConfirm={handleLogout}
        onCancel={() => setLogoutModal(false)}
      />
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
  ownerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#0F1F35",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 16,
  },
  avatarEmoji: {
    fontSize: 28,
  },
  ownerInfo: {
    flex: 1,
  },
  ownerName: {
    fontSize: 18,
    fontWeight: "900",
    color: "#0F172A",
  },
  ownerEmail: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
  },
  adminBadge: {
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
    alignSelf: "flex-start",
  },
  adminBadgeText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#92400E",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  cardHeading: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4,
  },
  cardSub: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 12,
  },
  ruleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderColor: "#F8FAFC",
  },
  ruleLabel: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "600",
  },
  ruleValue: {
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "800",
  },
  syncRow: {
    flexDirection: "row",
    marginTop: 8,
    alignItems: "flex-start",
  },
  syncDot: {
    fontSize: 14,
    marginRight: 10,
    marginTop: 2,
  },
  syncTextCol: {
    flex: 1,
  },
  syncTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  syncDesc: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    lineHeight: 16,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEF2F2",
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: "#FCA5A5",
    gap: 8,
  },
  logoutIcon: {
    fontSize: 18,
  },
  logoutText: {
    color: "#DC2626",
    fontSize: 14,
    fontWeight: "800",
  },
  switchModeBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0F1F35",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#1E293B",
  },
  switchModeIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#1E293B",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  switchModeIcon: {
    fontSize: 22,
  },
  switchModeTextCol: {
    flex: 1,
  },
  switchModeTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  switchModeSub: {
    fontSize: 12,
    color: "#94A3B8",
    marginTop: 2,
  },
  switchModeArrow: {
    fontSize: 20,
    color: "#38BDF8",
    fontWeight: "bold",
    marginLeft: 8,
  },
});
