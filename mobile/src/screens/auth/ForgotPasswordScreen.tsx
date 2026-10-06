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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../../navigation/types";
import { authApi } from "../../api/authApi";
import { Button } from "../../components/Button";
import { Input } from "../../components/Input";

type Props = NativeStackScreenProps<AuthStackParamList, "ForgotPassword">;

export const ForgotPasswordScreen: React.FC<Props> = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSendReset() {
    if (!email.trim() || !email.includes("@")) {
      Alert.alert("Validation", "Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      await authApi.forgotPassword(email.trim());
      setSubmitted(true);
    } catch (err: any) {
      Alert.alert("Error", err.message || "Unable to send reset email.");
    } finally {
      setLoading(false);
    }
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
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.backText}>← Back to Login</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.title}>Forgot Password</Text>
          <Text style={styles.subtitle}>
            Enter the email address registered with your account
          </Text>
        </View>

        <View style={styles.card}>
          {submitted ? (
            <View style={styles.successBox}>
              <Text style={styles.successIcon}>✉️</Text>
              <Text style={styles.successTitle}>Reset Email Sent</Text>
              <Text style={styles.successMessage}>
                If an account exists for {email}, a password reset token has been sent.
              </Text>
              <Button
                title="Enter Reset Token"
                onPress={() => navigation.navigate("ResetPassword")}
                style={styles.actionBtn}
              />
              <Button
                title="Back to Login"
                onPress={() => navigation.navigate("Login")}
                variant="outline"
                style={styles.actionBtn}
              />
            </View>
          ) : (
            <>
              <Input
                label="Registered Email"
                placeholder="name@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Button
                title={loading ? "Sending Link..." : "Send Reset Link"}
                onPress={handleSendReset}
                isLoading={loading}
                size="large"
                style={styles.actionBtn}
              />

              <TouchableOpacity
                style={styles.tokenLink}
                onPress={() => navigation.navigate("ResetPassword")}
              >
                <Text style={styles.tokenText}>Already have a reset token? Enter it here</Text>
              </TouchableOpacity>
            </>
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
  },
  backBtn: {
    alignSelf: "flex-start",
    paddingVertical: 10,
    marginBottom: 12,
  },
  backText: {
    color: "#1769E0",
    fontSize: 14,
    fontWeight: "700",
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 26,
    fontWeight: "900",
    color: "#0F1F35",
  },
  subtitle: {
    fontSize: 14,
    color: "#64748B",
    marginTop: 4,
    lineHeight: 20,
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
  actionBtn: {
    marginTop: 12,
  },
  tokenLink: {
    marginTop: 20,
    alignItems: "center",
  },
  tokenText: {
    color: "#1769E0",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  successBox: {
    alignItems: "center",
    paddingVertical: 10,
  },
  successIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  successTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 8,
  },
  successMessage: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
});
