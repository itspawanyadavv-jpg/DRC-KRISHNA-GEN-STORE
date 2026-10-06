import React, { useContext, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from "react-native";
import { AuthContext } from "../context/AuthContext";

export default function LoginScreen({ navigation }) {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!email.trim() || !password) return Alert.alert("Missing details", "Enter email and password.");
    try { setBusy(true); await login(email.trim().toLowerCase(), password); }
    catch (e) { Alert.alert("Login failed", e.message); } finally { setBusy(false); }
  }
  return <KeyboardAvoidingView style={s.bg} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <View style={s.card}>
      <Text style={s.logo}>🛒</Text><Text style={s.brand}>DRC Krishna Gen Store</Text>
      <Text style={s.sub}>Fresh essentials delivered to your door</Text>
      <Text style={s.label}>Email</Text><TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" />
      <Text style={s.label}>Password</Text><TextInput style={s.input} value={password} onChangeText={setPassword} secureTextEntry placeholder="Minimum 8 characters" />
      <TouchableOpacity style={s.btn} onPress={submit} disabled={busy}><Text style={s.btnText}>{busy ? "Signing in..." : "Sign in"}</Text></TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate("Register")}><Text style={s.link}>New customer? Create an account</Text></TouchableOpacity><TouchableOpacity onPress={()=>navigation.navigate("ForgotPassword")}><Text style={{color:"#1769E0",fontWeight:"800",textAlign:"center",marginTop:12}}>Forgot password?</Text></TouchableOpacity>
    </View>
  </KeyboardAvoidingView>;
}
const s=StyleSheet.create({bg:{flex:1,backgroundColor:"#0F1F35",justifyContent:"center",padding:20},card:{backgroundColor:"#fff",borderRadius:24,padding:24},logo:{fontSize:42,textAlign:"center"},brand:{fontSize:25,fontWeight:"800",textAlign:"center",color:"#101828",marginTop:8},sub:{textAlign:"center",color:"#667085",marginVertical:8,marginBottom:24},label:{fontWeight:"700",color:"#344054",marginBottom:7},input:{height:52,borderWidth:1,borderColor:"#D0D5DD",borderRadius:12,paddingHorizontal:14,marginBottom:16,fontSize:16},btn:{height:54,borderRadius:12,backgroundColor:"#1769E0",alignItems:"center",justifyContent:"center"},btnText:{color:"#fff",fontSize:17,fontWeight:"800"},link:{color:"#1769E0",textAlign:"center",fontWeight:"700",marginTop:20}});
