import React,{useContext} from "react";
import {View,Text,TouchableOpacity,StyleSheet} from "react-native";
import {AuthContext} from "../context/AuthContext";
export default function ProfileScreen({navigation}){
 const {user,logout}=useContext(AuthContext);
 return <View style={s.bg}><Text style={s.h}>Profile</Text><View style={s.card}><Text style={s.avatar}>👤</Text><Text style={s.name}>{user?.name}</Text><Text style={s.muted}>{user?.email}</Text><Text style={s.muted}>{user?.role}</Text></View>
 <TouchableOpacity style={s.item} onPress={()=>navigation.navigate("Addresses")}><Text style={s.itemText}>📍 Delivery addresses</Text><Text>›</Text></TouchableOpacity>
 <TouchableOpacity style={s.item} onPress={()=>navigation.navigate("Orders")}><Text style={s.itemText}>📦 My orders</Text><Text>›</Text></TouchableOpacity>
 <TouchableOpacity style={s.logout} onPress={logout}><Text style={s.logoutText}>Sign out</Text></TouchableOpacity></View>
}
const s=StyleSheet.create({bg:{flex:1,backgroundColor:"#F5F7FA",padding:18,paddingTop:55},h:{fontSize:28,fontWeight:"900",marginBottom:16},card:{backgroundColor:"#fff",borderRadius:16,padding:22,alignItems:"center",marginBottom:12},avatar:{fontSize:45},name:{fontSize:21,fontWeight:"900",marginTop:8},muted:{color:"#667085",marginTop:4},item:{backgroundColor:"#fff",padding:18,borderRadius:14,marginBottom:8,flexDirection:"row",justifyContent:"space-between"},itemText:{fontWeight:"800"},logout:{marginTop:20,height:52,borderWidth:1,borderColor:"#D92D20",borderRadius:12,justifyContent:"center",alignItems:"center"},logoutText:{color:"#D92D20",fontWeight:"900"}});
