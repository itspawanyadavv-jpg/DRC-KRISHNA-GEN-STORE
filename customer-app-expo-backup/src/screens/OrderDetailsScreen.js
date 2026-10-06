import React,{useEffect,useState} from "react";
import {View,Text,TouchableOpacity,StyleSheet,Alert,ScrollView,ActivityIndicator} from "react-native";
import {getOrder,cancelOrder} from "../api/storeApi";

const steps=["PLACED","ACCEPTED","PACKING","OUT_FOR_DELIVERY","DELIVERED"];
export default function OrderDetailsScreen({route,navigation}){
 const [o,setO]=useState(null),[busy,setBusy]=useState(true);
 async function load(){try{setO(await getOrder(route.params.id))}catch(e){Alert.alert("Order",e.message)}finally{setBusy(false)}}
 useEffect(()=>{load()},[]);
 async function cancel(){try{setBusy(true);await cancelOrder(o.id);await load()}catch(e){Alert.alert("Cannot cancel",e.message)}finally{setBusy(false)}}
 if(busy&&!o)return <View style={s.center}><ActivityIndicator size="large" color="#1769E0"/></View>;
 const idx=steps.indexOf(o.status);
 return <ScrollView style={s.bg} contentContainerStyle={{padding:18,paddingTop:55}}><Text style={s.h}>Order #{o.id}</Text><View style={s.card}><Text style={s.status}>{o.status}</Text><Text style={s.muted}>{new Date(o.createdAt).toLocaleString()}</Text></View>
 <View style={s.card}><Text style={s.section}>Status</Text>{steps.map((x,i)=><View key={x} style={s.step}><View style={[s.dot,i<=idx&&s.done]}/><Text style={[s.stepText,i<=idx&&s.stepDone]}>{x.replaceAll("_"," ")}</Text></View>)}</View>
 <View style={s.card}><Text style={s.section}>Items</Text>{o.items?.map(i=><View key={i.productId} style={s.item}><Text style={{flex:1,fontWeight:"700"}}>{i.name} × {i.quantity}</Text><Text>₹{Number(i.lineTotal).toLocaleString("en-IN")}</Text></View>)}<View style={s.totalRow}><Text>Subtotal</Text><Text>₹{Number(o.subtotal).toLocaleString("en-IN")}</Text></View><View style={s.totalRow}><Text>Delivery</Text><Text>₹{Number(o.deliveryFee).toLocaleString("en-IN")}</Text></View><View style={s.totalRow}><Text style={s.total}>Total</Text><Text style={s.total}>₹{Number(o.total).toLocaleString("en-IN")}</Text></View></View>
 <View style={s.card}><Text style={s.section}>Delivery</Text><Text>{o.customerName} • {o.customerPhone}</Text><Text style={s.muted}>{o.deliveryAddress}</Text><Text style={s.muted}>Payment: {o.paymentMethod} • {o.paymentStatus}</Text></View>
 {["PLACED","ACCEPTED"].includes(o.status)&&<TouchableOpacity style={s.cancel} onPress={()=>Alert.alert("Cancel order","Are you sure?",[{text:"No"},{text:"Cancel",style:"destructive",onPress:cancel}])}><Text style={s.cancelText}>Cancel order</Text></TouchableOpacity>}
 <TouchableOpacity onPress={()=>navigation.goBack()}><Text style={s.back}>Back</Text></TouchableOpacity>
 </ScrollView>
}
const s=StyleSheet.create({bg:{flex:1,backgroundColor:"#F5F7FA"},center:{flex:1,justifyContent:"center",alignItems:"center"},h:{fontSize:28,fontWeight:"900",marginBottom:14},card:{backgroundColor:"#fff",borderRadius:15,padding:17,marginBottom:10},status:{fontWeight:"900",fontSize:18,color:"#1769E0"},muted:{color:"#667085",marginTop:5},section:{fontSize:18,fontWeight:"900",marginBottom:12},step:{flexDirection:"row",alignItems:"center",marginBottom:12},dot:{width:12,height:12,borderRadius:6,borderWidth:2,borderColor:"#98A2B3",marginRight:12},done:{backgroundColor:"#12B76A",borderColor:"#12B76A"},stepText:{color:"#667085"},stepDone:{color:"#101828",fontWeight:"800"},item:{flexDirection:"row",paddingVertical:8,borderBottomWidth:1,borderColor:"#F2F4F7"},totalRow:{flexDirection:"row",justifyContent:"space-between",paddingTop:10},total:{fontWeight:"900",fontSize:17},cancel:{height:50,borderRadius:11,borderWidth:1,borderColor:"#D92D20",alignItems:"center",justifyContent:"center"},cancelText:{color:"#D92D20",fontWeight:"900"},back:{textAlign:"center",color:"#1769E0",fontWeight:"800",padding:18}});
