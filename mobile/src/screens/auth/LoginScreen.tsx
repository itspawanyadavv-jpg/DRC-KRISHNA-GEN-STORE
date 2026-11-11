import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import * as WebBrowser from "expo-web-browser";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../../navigation/types";
import { useAuth } from "../../context/AuthContext";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";
import { storage } from "../../utils/storage";

WebBrowser.maybeCompleteAuthSession();

type Props = NativeStackScreenProps<AuthStackParamList, "Login">;

export const LoginScreen: React.FC<Props> = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const { login, refreshAuth } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [roleHint, setRoleHint] = useState<"CUSTOMER" | "ADMIN">(
    route.params?.initialRole || "CUSTOMER"
  );

  async function handleGoogleLogin() {
    try {
      setGoogleLoading(true);
      const authUrl = "https://13-206-156-137.sslip.io/login?mobile=1";
      const result = await WebBrowser.openAuthSessionAsync(authUrl, "drckrishna://");

      if (result.type === "success" && result.url) {
        const urlStr = result.url.replace("#", "?");
        const queryIdx = urlStr.indexOf("?");
        if (queryIdx !== -1) {
          const queryString = urlStr.substring(queryIdx + 1);
          const params = new URLSearchParams(queryString);
          const token = params.get("token");
          const userStr = params.get("user");
          if (token) {
            await storage.setToken(token);
            if (userStr) {
              try {
                await storage.setUser(JSON.parse(userStr));
              } catch (_) {}
            }
            await refreshAuth();
            return;
          }
        }
      }
    } catch (err: any) {
      Alert.alert("Google Sign-In", err.message || "Failed to sign in with Google.");
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleLogin() {
    if (!email.trim() || !password) {
      Alert.alert("Missing Information", "Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);
      const res = await login(email.trim(), password);
      // Login automatically triggers state change in RootNavigator
    } catch (err: any) {
      Alert.alert("Login Failed", err.message || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemoOwner() {
    setEmail("itspawanyadavv@gmail.com");
    setPassword("");
    setRoleHint("ADMIN");
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: Math.max(insets.top, 24) + 16, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.logoBadge}>
            <Text style={styles.logoEmoji}>🛍️</Text>
          </View>
          <Text style={styles.brandTitle}>DRC Krishna</Text>
          <Text style={styles.brandSubtitle}>General Store & Daily Grocery</Text>
        </View>

        {/* Role toggle tab */}
        <View style={styles.roleTabs}>
          <TouchableOpacity
            style={[styles.roleTab, roleHint === "CUSTOMER" && styles.roleTabActive]}
            onPress={() => setRoleHint("CUSTOMER")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.roleTabText,
                roleHint === "CUSTOMER" && styles.roleTabTextActive,
              ]}
            >
              Customer Login
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.roleTab, roleHint === "ADMIN" && styles.roleTabActive]}
            onPress={() => setRoleHint("ADMIN")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.roleTabText,
                roleHint === "ADMIN" && styles.roleTabTextActive,
              ]}
            >
              Store Owner Login
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.formTitle}>
            {roleHint === "CUSTOMER" ? "Sign In to Shop" : "Owner Portal Access"}
          </Text>

          <Input
            label="Email Address"
            placeholder="your-email@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Input
            label="Password"
            placeholder="••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity
            style={styles.forgotBtn}
            onPress={() => navigation.navigate("ForgotPassword")}
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </TouchableOpacity>

          <Button
            title={loading ? "Signing In..." : "Sign In"}
            onPress={handleLogin}
            isLoading={loading}
            size="large"
            style={styles.submitBtn}
          />

          {roleHint === "ADMIN" && (
            <TouchableOpacity style={styles.demoBtn} onPress={fillDemoOwner}>
              <Text style={styles.demoText}>
                Use owner email (itspawanyadavv@gmail.com)
              </Text>
            </TouchableOpacity>
          )}

          {roleHint === "CUSTOMER" && (
            <>
              <View style={styles.dividerRow}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                style={styles.googleBtn}
                onPress={handleGoogleLogin}
                disabled={googleLoading}
                activeOpacity={0.8}
              >
                <View style={styles.googleIconBadge}>
                  <Text style={styles.googleIconText}>G</Text>
                </View>
                <Text style={styles.googleBtnText}>
                  {googleLoading ? "Signing in..." : "Continue with Google"}
                </Text>
              </TouchableOpacity>
            </>
          )}

          {roleHint === "CUSTOMER" && (
            <View style={styles.registerRow}>
              <Text style={styles.registerPrompt}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate("Register")}>
                <Text style={styles.registerLink}>Register</Text>
              </TouchableOpacity>
            </View>
          )}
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
  scrollContent: {
    paddingHorizontal: 20,
    flexGrow: 1,
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 24,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "#0F1F35",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    shadowColor: "#0F1F35",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  logoEmoji: {
    fontSize: 32,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: "900",
    color: "#0F1F35",
    letterSpacing: 0.3,
  },
  brandSubtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 4,
    fontWeight: "500",
  },
  roleTabs: {
    flexDirection: "row",
    backgroundColor: "#E2E8F0",
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  roleTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 10,
  },
  roleTabActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  roleTabText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
  },
  roleTabTextActive: {
    color: "#0F1F35",
    fontWeight: "800",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 22,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#F1F5F9",
  },
  formTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 18,
  },
  forgotBtn: {
    alignSelf: "flex-end",
    marginBottom: 18,
  },
  forgotText: {
    fontSize: 13,
    color: "#1769E0",
    fontWeight: "600",
  },
  submitBtn: {
    marginTop: 4,
  },
  demoBtn: {
    marginTop: 14,
    padding: 8,
    alignItems: "center",
  },
  demoText: {
    fontSize: 12,
    color: "#64748B",
    textDecorationLine: "underline",
    textAlign: "center",
  },
  registerRow: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },
  registerPrompt: {
    fontSize: 14,
    color: "#64748B",
  },
  registerLink: {
    fontSize: 14,
    color: "#1769E0",
    fontWeight: "700",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E2E8F0",
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: "#94A3B8",
    fontWeight: "600",
  },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingVertical: 13,
    marginBottom: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  googleIconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#4285F4",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  googleIconText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  googleBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#1E293B",
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "600",
    color: "#0F172A",
  },
  modalCloseBtn: {
    padding: 8,
  },
  modalCloseText: {
    fontSize: 18,
    color: "#64748B",
    fontWeight: "bold",
  },
});
