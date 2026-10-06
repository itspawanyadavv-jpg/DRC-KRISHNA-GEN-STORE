import React,{useEffect,useState} from "react";
import {View,Text,TextInput,TouchableOpacity,StyleSheet,Alert,ScrollView,FlatList} from "react-native";
import {getAddresses,addAddress,deleteAddress} from "../api/storeApi";

const blank={fullName:"",phone:"",line1:"",line2:"",city:"",pincode:"",latitude:"28.6139",longitude:"77.2090"};
export default function AddressesScreen({route,navigation}){
 const [items,setItems]=useState([]),[v,setV]=useState(blank),[busy,setBusy]=useState(false);
 async function load(){try{setItems(await getAddresses())}catch(e){Alert.alert("Addresses",e.message)}}
 useEffect(()=>{load()},[]);
 async function save(){try{setBusy(true);await addAddress({...v,latitude:Number(v.latitude),longitude:Number(v.longitude)});setV(blank);await load();Alert.alert("Saved","Address added.")}catch(e){Alert.alert("Invalid address",e.message)}finally{setBusy(false)}}
 return <ScrollView style={s.bg} contentContainerStyle={{padding:18,paddingTop:55}}><Text style={s.h}>Delivery Addresses</Text>
 <Text style={s.info}>Enter latitude/longitude for delivery-radius checking. The defaults are near Delhi.</Text>
 {items.map(a=><View style={s.addr} key={a.id}><Text style={s.name}>{a.fullName}</Text><Text>{a.phone}</Text><Text>{a.line1}{a.line2?`, ${a.line2}`:""}</Text><Text>{a.city} - {a.pincode}</Text><TouchableOpacity onPress={async()=>{await deleteAddress(a.id);load()}}><Text style={s.del}>Delete</Text></TouchableOpacity></View>)}
 <Text style={s.section}>Add new address</Text>
 {Object.keys(blank).map(k=><TextInput key={k} style={s.input} placeholder={k.replace(/([A-Z])/g," $1")} value={v[k]} onChangeText={x=>setV({...v,[k]:x})} keyboardType={["phone","pincode","latitude","longitude"].includes(k)?"numeric":"default"}/>)}
 <TouchableOpacity style={s.btn} onPress={save} disabled={busy}><Text style={s.bt}>{busy?"Saving...":"Save address"}</Text></TouchableOpacity>
 <TouchableOpacity style={s.back} onPress={()=>navigation.goBack()}><Text style={s.link}>Back</Text></TouchableOpacity>
 </ScrollView>
}
const s=StyleSheet.create({bg:{flex:1,backgroundColor:"#F5F7FA"},h:{fontSize:28,fontWeight:"900",marginBottom:7},info:{color:"#667085",marginBottom:18},addr:{backgroundColor:"#fff",borderRadius:14,padding:15,marginBottom:10},name:{fontWeight:"900",fontSize:16},del:{color:"#D92D20",fontWeight:"800",marginTop:8},section:{fontSize:20,fontWeight:"900",marginVertical:15},input:{backgroundColor:"#fff",height:50,borderWidth:1,borderColor:"#D0D5DD",borderRadius:10,paddingHorizontal:13,marginBottom:10},btn:{height:52,backgroundColor:"#1769E0",borderRadius:11,alignItems:"center",justifyContent:"center"},bt:{color:"#fff",fontWeight:"900"},back:{alignItems:"center",padding:18},link:{color:"#1769E0",fontWeight:"800"}});
