import React,{useCallback,useState} from "react";
import {View,Text,TouchableOpacity,FlatList,StyleSheet,ActivityIndicator,Alert} from "react-native";
import {getOrders} from "../api/storeApi";
import {useFocusEffect} from "@react-navigation/native";

export default function OrdersScreen({navigation}){
 const [orders,setOrders]=useState([]),[busy,setBusy]=useState(true);
 const load=useCallback(async()=>{try{setOrders(await getOrders())}catch(e){Alert.alert("Orders",e.message)}finally{setBusy(false)}},[]);
 useFocusEffect(useCallback(()=>{setBusy(true);load()},[load]));
 if(busy)return <View style={s.center}><ActivityIndicator size="large" color="#1769E0"/></View>;
 return <View style={s.bg}><Text style={s.h}>My Orders</Text><FlatList data={orders} contentContainerStyle={{padding:16}} keyExtractor={x=>String(x.id)} ListEmptyComponent={<Text style={s.empty}>No orders yet.</Text>} renderItem={({item:o})=><TouchableOpacity style={s.card} onPress={()=>navigation.navigate("OrderDetails",{id:o.id})}><View style={s.row}><Text style={s.order}>Order #{o.id}</Text><Text style={s.status}>{o.status}</Text></View><Text style={s.muted}>{new Date(o.createdAt).toLocaleString()}</Text><Text style={s.muted}>{o.items?.length||0} item(s) • {o.paymentMethod}</Text><Text style={s.total}>₹{Number(o.total).toLocaleString("en-IN")}</Text></TouchableOpacity>}/></View>
}
const s=StyleSheet.create({bg:{flex:1,backgroundColor:"#F5F7FA"},center:{flex:1,justifyContent:"center",alignItems:"center"},h:{fontSize:28,fontWeight:"900",padding:20,paddingTop:55,backgroundColor:"#fff"},card:{backgroundColor:"#fff",borderRadius:15,padding:16,marginBottom:10},row:{flexDirection:"row",justifyContent:"space-between"},order:{fontWeight:"900",fontSize:17},status:{fontWeight:"900",color:"#1769E0"},muted:{color:"#667085",marginTop:5},total:{fontSize:20,fontWeight:"900",marginTop:10},empty:{textAlign:"center",color:"#667085",marginTop:40}});
