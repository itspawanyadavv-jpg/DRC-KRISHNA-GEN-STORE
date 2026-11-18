import React from "react";
import { View, ActivityIndicator, StyleSheet, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuth } from "../context/AuthContext";
import { AuthStackParamList } from "./types";
import { LoginScreen } from "../screens/auth/LoginScreen";
import { RegisterScreen } from "../screens/auth/RegisterScreen";
import { ForgotPasswordScreen } from "../screens/auth/ForgotPasswordScreen";
import { ResetPasswordScreen } from "../screens/auth/ResetPasswordScreen";
import { CustomerNavigator } from "./CustomerNavigator";
import { OwnerNavigator } from "./OwnerNavigator";

const AuthStack = createNativeStackNavigator<AuthStackParamList>();

export function RootNavigator() {
  const { user, role, activeRole, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1769E0" />
        <Text style={styles.loadingText}>Opening DRC Krishna Gen Store...</Text>
      </View>
    );
  }

  const effectiveRole = activeRole || role;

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
      {!user ? (
        // Unauthenticated Auth Flow
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
          <AuthStack.Screen name="Login" component={LoginScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
          <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <AuthStack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        </AuthStack.Navigator>
      ) : effectiveRole === "ADMIN" ? (
        // Store Owner / Administrator Mode
        <OwnerNavigator />
      ) : (
        // Verified Customer Shopping Mode
        <CustomerNavigator />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: "#0F1F35",
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    color: "#94A3B8",
    fontSize: 14,
    fontWeight: "600",
    marginTop: 14,
  },
});
