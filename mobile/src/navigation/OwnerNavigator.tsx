import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  OwnerStackParamList,
  OwnerTabParamList,
} from "./types";
import { DashboardScreen } from "../screens/owner/DashboardScreen";
import { OwnerOrdersScreen } from "../screens/owner/OwnerOrdersScreen";
import { OwnerProductsScreen } from "../screens/owner/OwnerProductsScreen";
import { OwnerCategoriesScreen } from "../screens/owner/OwnerCategoriesScreen";
import { OwnerProfileScreen } from "../screens/owner/OwnerProfileScreen";
import { OwnerOrderDetailsScreen } from "../screens/owner/OwnerOrderDetailsScreen";
import { OwnerProductFormScreen } from "../screens/owner/OwnerProductFormScreen";

const Stack = createNativeStackNavigator<OwnerStackParamList>();
const Tabs = createBottomTabNavigator<OwnerTabParamList>();

function TabIcon({ emoji, label, focused }: { emoji: string; label: string; focused: boolean }) {
  return (
    <View style={styles.tabIconBox}>
      <Text style={styles.tabEmoji}>{emoji}</Text>
      <Text style={[styles.tabLabel, focused && styles.tabLabelActive]}>
        {label}
      </Text>
    </View>
  );
}

function MainOwnerTabs() {
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
      }}
    >
      <Tabs.Screen
        name="DashboardTab"
        component={DashboardScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="📊" label="Dashboard" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="OrdersTab"
        component={OwnerOrdersScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="📦" label="Orders" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="ProductsTab"
        component={OwnerProductsScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="🛒" label="Inventory" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="CategoriesTab"
        component={OwnerCategoriesScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="📂" label="Aisles" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="ProfileTab"
        component={OwnerProfileScreen}
        options={{
          tabBarIcon: ({ focused }) => (
            <TabIcon emoji="⚙️" label="Settings" focused={focused} />
          ),
        }}
      />
    </Tabs.Navigator>
  );
}

export function OwnerNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="OwnerTabs" component={MainOwnerTabs} />
      <Stack.Screen name="OwnerOrderDetails" component={OwnerOrderDetailsScreen} />
      <Stack.Screen name="OwnerProductForm" component={OwnerProductFormScreen} />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 64,
    backgroundColor: "#0F1F35",
    borderTopWidth: 1,
    borderColor: "#1E293B",
    paddingTop: 6,
    paddingBottom: 6,
  },
  tabIconBox: {
    alignItems: "center",
    justifyContent: "center",
    width: 60,
  },
  tabEmoji: {
    fontSize: 20,
  },
  tabLabel: {
    fontSize: 10,
    color: "#94A3B8",
    fontWeight: "600",
    marginTop: 2,
  },
  tabLabelActive: {
    color: "#60A5FA",
    fontWeight: "800",
  },
});
