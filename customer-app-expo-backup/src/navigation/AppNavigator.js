import React, { useContext } from "react";
import { Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { AuthContext } from "../context/AuthContext";
import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import ForgotPasswordScreen from "../screens/ForgotPasswordScreen";
import ResetPasswordScreen from "../screens/ResetPasswordScreen";
import HomeScreen from "../screens/HomeScreen";
import CartScreen from "../screens/CartScreen";
import OrdersScreen from "../screens/OrdersScreen";
import ProfileScreen from "../screens/ProfileScreen";
import CheckoutScreen from "../screens/CheckoutScreen";
import AddressesScreen from "../screens/AddressesScreen";
import OrderDetailsScreen from "../screens/OrderDetailsScreen";

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

function MainTabs() {
  return <Tabs.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: "#1769E0" }}>
    <Tabs.Screen name="Home" component={HomeScreen} options={{ tabBarIcon: () => <TextIcon t="⌂" /> }} />
    <Tabs.Screen name="Cart" component={CartScreen} options={{ tabBarIcon: () => <TextIcon t="🛒" /> }} />
    <Tabs.Screen name="Orders" component={OrdersScreen} options={{ tabBarIcon: () => <TextIcon t="📦" /> }} />
    <Tabs.Screen name="Profile" component={ProfileScreen} options={{ tabBarIcon: () => <TextIcon t="👤" /> }} />
  </Tabs.Navigator>;
}
function TextIcon({ t }) { return <>{/* native tab icon fallback */}<Text style={{fontSize:18}}>{t}</Text></>; }

export default function AppNavigator() {
  const { user, loading } = useContext(AuthContext);
  if (loading) return null;
  return (
    <NavigationContainer
      linking={{
        prefixes: ["drckrishna://"],
        config: {
          screens: {
            Login: "login",
            Register: "register",
            ForgotPassword: "forgot-password",
            ResetPassword: "reset-password",
          },
        },
      }}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
            <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Main" component={MainTabs} />
            <Stack.Screen name="Checkout" component={CheckoutScreen} />
            <Stack.Screen name="Addresses" component={AddressesScreen} />
            <Stack.Screen name="OrderDetails" component={OrderDetailsScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
