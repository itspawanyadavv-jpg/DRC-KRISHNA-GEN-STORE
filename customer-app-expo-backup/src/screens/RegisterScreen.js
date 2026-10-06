import React, { useContext, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView } from "react-native";
import { AuthContext } from "../context/AuthContext";

export default function RegisterScreen({ navigation }) {
  const { register } = useContext(AuthContext);
  const [v,setV]=useState({name:"",email:"",phone:"",password:""});
  const [busy,setBusy]=useState(false);
  const set=(k,x)=>setV({...v,[k]:x});
  async function submit(){
    if(Object.values(v).some(x=>!x.trim())) return Alert.alert("Missing details","Fill all fields.");
    try{setBusy(true);await register(v.name.trim(),v.email.trim().toLowerCase(),v.phone.trim(),v.password);}
    catch(e){Alert.alert("Registration failed",e.message);}finally{setBusy(false);}
  }
  return <ScrollView contentContainerStyle={s.bg}><View style={s.card}>
    <Text style={s.h}>Create account</Text><Text style={s.sub}>Start shopping at DRC Krishna Gen Store</Text>
    {[[ "name","Full name"],["email","Email"],["phone","10-digit phone"],["password","Password"]].map(([k,p])=>
      <View key={k}><Text style={s.label}>{p}</Text><TextInput style={s.input} value={v[k]} onChangeText={x=>set(k,x)} placeholder={p} secureTextEntry={k==="password"} keyboardType={k==="email"?"email-address":k==="phone"?"phone-pad":"default"} autoCapitalize={k==="email"?"none":"sentences"}/></View>)}
    <TouchableOpacity style={s.btn} onPress={submit} disabled={busy}><Text style={s.bt}>{busy?"Creating...":"Create account"}</Text></TouchableOpacity>
    <TouchableOpacity onPress={()=>navigation.goBack()}><Text style={s.link}>Already have an account? Sign in</Text></TouchableOpacity>
  </View></ScrollView>;
}
const s=StyleSheet.create({bg:{flexGrow:1,backgroundColor:"#0F1F35",justifyContent:"center",padding:20},card:{backgroundColor:"#fff",borderRadius:24,padding:24},h:{fontSize:28,fontWeight:"800",color:"#101828"},sub:{color:"#667085",marginTop:5,marginBottom:22},label:{fontWeight:"700",marginBottom:6,color:"#344054"},input:{height:52,borderWidth:1,borderColor:"#D0D5DD",borderRadius:12,paddingHorizontal:14,marginBottom:14,fontSize:16},btn:{height:54,backgroundColor:"#1769E0",borderRadius:12,justifyContent:"center",alignItems:"center",marginTop:5},bt:{color:"#fff",fontWeight:"800",fontSize:16},link:{textAlign:"center",color:"#1769E0",fontWeight:"700",marginTop:18}});
