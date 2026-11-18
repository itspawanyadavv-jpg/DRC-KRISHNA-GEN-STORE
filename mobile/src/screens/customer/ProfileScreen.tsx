import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { CustomerStackParamList } from "../../navigation/types";
import { useAuth } from "../../context/AuthContext";
import { Header } from "../../components/Header";
import { ConfirmModal } from "../../components/ConfirmModal";

type NavProp = NativeStackNavigationProp<CustomerStackParamList>;

export const ProfileScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NavProp>();
  const { user, logout, switchMode } = useAuth();

  const [logoutModal, setLogoutModal] = useState(false);

  const handleLogout = async () => {
    try {
      setLogoutModal(false);
      await logout();
    } catch (e: any) {
      Alert.alert("Logout", e.message || "Failed to logout.");
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="My Profile"
        subtitle="Manage your account & preferences"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: insets.bottom + 40 },
        ]}
      >
        {/* If Store Owner is in Customer View, provide 1-tap jump to Owner Portal */}
        {user?.role === "ADMIN" && (
          <TouchableOpacity
            style={styles.adminSwitchBanner}
            onPress={() => switchMode("ADMIN")}
            activeOpacity={0.8}
          >
            <View style={styles.adminSwitchIconBox}>
              <Text style={styles.adminSwitchIcon}>👑</Text>
            </View>
            <View style={styles.adminSwitchTextCol}>
              <Text style={styles.adminSwitchTitle}>Store Owner Dashboard</Text>
              <Text style={styles.adminSwitchSub}>You are logged in as Owner. Tap to manage orders & store.</Text>
            </View>
            <Text style={styles.adminSwitchArrow}>→</Text>
          </TouchableOpacity>
        )}

        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.name ? user.name.charAt(0).toUpperCase() : "👤"}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || "Customer"}</Text>
            <Text style={styles.userEmail}>{user?.email || "No email"}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{user?.role === "ADMIN" ? "Store Owner (Shopping View)" : "Verified Customer"}</Text>
            </View>
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionHeading}>Account Settings</Text>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate("Addresses")}
            activeOpacity={0.7}
          >
            <Text style={styles.menuIcon}>📍</Text>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>Manage Delivery Addresses</Text>
              <Text style={styles.menuSub}>Add, edit, or remove home and work addresses</Text>
            </View>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => navigation.navigate("ChangePassword")}
            activeOpacity={0.7}
          >
            <Text style={styles.menuIcon}>🔒</Text>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>Change Password</Text>
              <Text style={styles.menuSub}>Update your account security password</Text>
            </View>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() =>
              navigation.navigate("MainTabs" as any, { screen: "OrdersTab" })
            }
            activeOpacity={0.7}
          >
            <Text style={styles.menuIcon}>📦</Text>
            <View style={styles.menuTextCol}>
              <Text style={styles.menuTitle}>Order History</Text>
              <Text style={styles.menuSub}>View past orders, invoices, and status</Text>
            </View>
            <Text style={styles.menuArrow}>→</Text>
          </TouchableOpacity>
        </View>

        {/* Store Help & Info */}
        <View style={styles.menuSection}>
          <Text style={styles.sectionHeading}>About Store</Text>

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>DRC Krishna Gen Store</Text>
            <Text style={styles.infoDesc}>
              Daily groceries, fresh dairy, household essentials, packaged foods, and staples.
            </Text>
            <TouchableOpacity
              onPress={() => Linking.openURL("tel:+917503797407")}
              activeOpacity={0.7}
              style={{ marginVertical: 4 }}
            >
              <Text style={[styles.infoPhone, { color: "#1769E0", fontWeight: "700" }]}>
                📞 Contact Store: +91 75037 97407
              </Text>
            </TouchableOpacity>
            <Text style={styles.infoVersion}>App Version 1.0.0 (Production Release)</Text>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() => setLogoutModal(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.logoutIcon}>🚪</Text>
          <Text style={styles.logoutText}>Sign Out of Store</Text>
        </TouchableOpacity>
      </ScrollView>

      <ConfirmModal
        visible={logoutModal}
        title="Sign Out"
        message="Are you sure you want to sign out of your DRC Krishna account?"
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
  adminSwitchBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#0F1F35",
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#1E293B",
  },
  adminSwitchIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#1E293B",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  adminSwitchIcon: {
    fontSize: 20,
  },
  adminSwitchTextCol: {
    flex: 1,
  },
  adminSwitchTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FBBF24",
  },
  adminSwitchSub: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 2,
  },
  adminSwitchArrow: {
    fontSize: 18,
    color: "#FBBF24",
    fontWeight: "bold",
    marginLeft: 8,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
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
  avatarText: {
    fontSize: 26,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
  },
  userEmail: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 2,
  },
  roleBadge: {
    backgroundColor: "#EFF6FF",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
  },
  roleText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1769E0",
  },
  menuSection: {
    marginBottom: 20,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: "800",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  menuIcon: {
    fontSize: 22,
    marginRight: 14,
  },
  menuTextCol: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  menuSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  menuArrow: {
    fontSize: 18,
    color: "#94A3B8",
    fontWeight: "700",
    marginLeft: 8,
  },
  infoBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  infoDesc: {
    fontSize: 13,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 18,
  },
  infoPhone: {
    fontSize: 13,
    fontWeight: "700",
    color: "#1769E0",
    marginTop: 8,
  },
  infoVersion: {
    fontSize: 11,
    color: "#94A3B8",
    marginTop: 6,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEF2F2",
    borderRadius: 14,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#FCA5A5",
    gap: 8,
  },
  logoutIcon: {
    fontSize: 18,
  },
  logoutText: {
    color: "#DC2626",
    fontSize: 15,
    fontWeight: "800",
  },
});
