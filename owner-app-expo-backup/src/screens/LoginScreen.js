import React, { useContext, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { AuthContext } from "../context/AuthContext";

export default function LoginScreen() {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password) return Alert.alert("Missing details", "Please enter email and password.");
    try { setLoading(true); await login(email.trim(), password); }
    catch (error) { Alert.alert("Login Failed", error.message || "Invalid credentials."); }
    finally { setLoading(false); }
  }

  return <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.logoCircle}><Text style={styles.logo}>🛒</Text></View>
      <Text style={styles.brand}>DRC Krishna</Text><Text style={styles.store}>Gen Store</Text>
      <View style={styles.badge}><Text style={styles.badgeText}>OWNER PORTAL</Text></View>
      <View style={styles.card}>
        <Text style={styles.heading}>Owner Login</Text>
        <Text style={styles.description}>Login to manage your store</Text>
        <Text style={styles.label}>Email</Text>
        <TextInput style={styles.input} placeholder="admin@genstore.local" placeholderTextColor="#98A2B3" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} value={email} onChangeText={setEmail}/>
        <Text style={styles.label}>Password</Text>
        <TextInput style={styles.input} placeholder="Enter password" placeholderTextColor="#98A2B3" secureTextEntry value={password} onChangeText={setPassword}/>
        <TouchableOpacity style={styles.forgot}><Text style={styles.forgotText}>Forgot Password?</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.loginButton, loading && styles.disabled]} onPress={handleLogin} disabled={loading}>
          <Text style={styles.loginText}>{loading ? "Logging in..." : "Login →"}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  </KeyboardAvoidingView>;
}

const styles = StyleSheet.create({
  container:{flex:1,backgroundColor:"#0F1F35"},scroll:{flexGrow:1,justifyContent:"center",padding:24},logoCircle:{width:72,height:72,borderRadius:36,backgroundColor:"#FFF",alignSelf:"center",justifyContent:"center",alignItems:"center",marginBottom:12},logo:{fontSize:36},brand:{textAlign:"center",color:"#FFF",fontSize:30,fontWeight:"800"},store:{textAlign:"center",color:"#D0D5DD",fontSize:19},badge:{alignSelf:"center",borderWidth:1,borderColor:"#5279A5",paddingHorizontal:15,paddingVertical:7,borderRadius:20,marginTop:15,marginBottom:25},badgeText:{color:"#FFF",fontSize:11,fontWeight:"800",letterSpacing:1},card:{backgroundColor:"#FFF",borderRadius:24,padding:25},heading:{fontSize:28,color:"#101828",fontWeight:"800"},description:{color:"#667085",fontSize:15,marginTop:6,marginBottom:25},label:{color:"#344054",fontWeight:"600",marginBottom:7},input:{height:54,borderWidth:1,borderColor:"#D0D5DD",borderRadius:12,paddingHorizontal:15,fontSize:16,color:"#101828",marginBottom:17},forgot:{alignSelf:"flex-end",marginBottom:20},forgotText:{color:"#1769E0",fontWeight:"600"},loginButton:{height:55,backgroundColor:"#1769E0",borderRadius:12,alignItems:"center",justifyContent:"center"},disabled:{opacity:.6},loginText:{color:"#FFF",fontSize:17,fontWeight:"800"}
});
