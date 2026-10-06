import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  CustomerStackParamList,
  CustomerTabParamList,
} from "./types";
import { HomeScreen } from "../screens/customer/HomeScreen";
import { CategoriesScreen } from "../screens/customer/CategoriesScreen";
import { CartScreen } from "../screens/customer/CartScreen";
import { OrdersScreen } from "../screens/customer/OrdersScreen";
import { ProfileScreen } from "../screens/customer/ProfileScreen";
import { SearchScreen } from "../screens/customer/SearchScreen";
import { ProductDetailsScreen } from "../screens/customer/ProductDetailsScreen";
import { AddressesScreen } from "../screens/customer/AddressesScreen";
import { CheckoutScreen } from "../screens/customer/CheckoutScreen";
import { OrderDetailsScreen } from "../screens/customer/OrderDetailsScreen";
import { ChangePasswordScreen } from "../screens/customer/ChangePasswordScreen";
import { useCart } from "../context/CartContext";

const Stack = createNativeStackNavigator<CustomerStackParamList>();
const Tabs = createBottomTabNavigator<CustomerTabParamList>();

function TabIcon({ emoji, label, focused, badge }: { emoji: string; label: string; focused: boolean; badge?: number }) {
  return (
    <View style={styles.tabIconBox}>
      <View style={styles.emojiWrapper}>
        <Text style={styles.tabEmoji}>{emoji}</Text>
        {typeof badge === "number" && badge > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge > 99 ? "99+" : badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>
        {label}
      </Text>
    </View>
  );
}

function MainCustomerTabs() {
  const { itemCount } = useCart();

  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
      }}
    >
      <Tabs.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🏪" label="Store" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="CategoriesTab"
        component={CategoriesScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="📂" label="Aisles" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="CartTab"
        component={CartScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon
              emoji="🛒"
              label="Cart"
              focused={focused}
              badge={itemCount}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="OrdersTab"
        component={OrdersScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="📦" label="Orders" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="👤" label="Profile" focused={focused} />
          ),
        }}
      />
    </Tabs.Navigator>
  );
}

export function CustomerNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainCustomerTabs} />
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
      <Stack.Screen name="Addresses" component={AddressesScreen} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
      <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 64,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    paddingTop: 6,
    paddingBottom: 6,
  },
  tabIconBox: {
    alignItems: "center",
    justifyContent: "center",
    width: 60,
  },
  emojiWrapper: {
    position: "relative",
  },
  tabEmoji: {
    fontSize: 20,
  },
  tabLabel: {
    fontSize: 10,
    color: "#64748B",
    fontWeight: "600",
    marginTop: 2,
  },
  tabLabelActive: {
    color: "#1769E0",
    fontWeight: "800",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -10,
    backgroundColor: "#DC2626",
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontWeight: "800",
  },
});
