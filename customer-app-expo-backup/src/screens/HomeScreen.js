import React,{useEffect,useState} from "react";
import {View,Text,TextInput,FlatList,TouchableOpacity,StyleSheet,Alert,ActivityIndicator,Image,RefreshControl} from "react-native";
import {getProducts,getCategories,addToCart} from "../api/storeApi";
import {resolveMediaUrl} from "../api/api";

export default function HomeScreen({navigation}){
 const [products,setProducts]=useState([]),[categories,setCategories]=useState([]),[q,setQ]=useState(""),[cat,setCat]=useState(""),[busy,setBusy]=useState(true),[refreshing,setRefreshing]=useState(false);
 async function load(){
  try{setProducts((await getProducts({q,categoryId:cat})).content||[]);setCategories(await getCategories());}
  catch(e){Alert.alert("Store unavailable",e.message)}finally{setBusy(false);setRefreshing(false)}
 }
 useEffect(()=>{load()},[cat]);
 async function search(){setBusy(true);await load()}
 async function add(p){try{await addToCart(p.id);Alert.alert("Added",`${p.name} added to cart.`)}catch(e){Alert.alert("Unable to add",e.message)}}
 return <View style={s.bg}><View style={s.header}><Text style={s.brand}>DRC Krishna</Text><Text style={s.tag}>Gen Store</Text>
 <TextInput style={s.search} placeholder="Search groceries..." value={q} onChangeText={setQ} onSubmitEditing={search}/></View>
 <View style={s.chips}><TouchableOpacity style={[s.chip,!cat&&s.active]} onPress={()=>setCat("")}><Text>All</Text></TouchableOpacity>{categories.map(c=><TouchableOpacity key={c.id} style={[s.chip,String(cat)===String(c.id)&&s.active]} onPress={()=>setCat(c.id)}><Text>{c.name}</Text></TouchableOpacity>)}</View>
 {busy?<ActivityIndicator style={{marginTop:40}} size="large" color="#1769E0"/>:
 <FlatList data={products} keyExtractor={x=>String(x.id)} numColumns={2} contentContainerStyle={s.list} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load()}}/>}
 renderItem={({item:p})=><View style={s.card}>{p.imageUrl?<Image source={{uri:resolveMediaUrl(p.imageUrl)}} style={s.image}/>:<View style={s.image}><Text style={{fontSize:32}}>🛍️</Text></View>}
 <Text style={s.name} numberOfLines={2}>{p.name}</Text><Text style={s.cat}>{p.categoryName||"Grocery"}</Text><Text style={s.price}>₹{Number(p.price).toLocaleString("en-IN")}</Text>
 <Text style={p.inStock?s.stock:s.out}>{p.inStock?`${p.stock} in stock`:"Out of stock"}</Text>
 <TouchableOpacity disabled={!p.inStock} style={[s.add,!p.inStock&&s.disabled]} onPress={()=>add(p)}><Text style={s.addText}>Add to cart</Text></TouchableOpacity></View>)} />
 }</View>
}
const s=StyleSheet.create({bg:{flex:1,backgroundColor:"#F5F7FA"},header:{backgroundColor:"#0F1F35",paddingTop:52,paddingHorizontal:18,paddingBottom:16},brand:{color:"#fff",fontSize:25,fontWeight:"900"},tag:{color:"#AAB8C8",marginBottom:15},search:{height:48,backgroundColor:"#fff",borderRadius:12,paddingHorizontal:14,fontSize:16},chips:{flexDirection:"row",padding:12,gap:8},chip:{backgroundColor:"#fff",borderRadius:18,paddingHorizontal:14,paddingVertical:8,borderWidth:1,borderColor:"#E4E7EC"},active:{backgroundColor:"#DCEBFF",borderColor:"#1769E0"},list:{padding:8},card:{backgroundColor:"#fff",borderRadius:16,margin:6,padding:12,width:"47%",elevation:2},image:{height:110,borderRadius:12,backgroundColor:"#F2F4F7",alignItems:"center",justifyContent:"center",marginBottom:10},name:{fontWeight:"800",color:"#101828",minHeight:38},cat:{fontSize:12,color:"#667085",marginTop:3},price:{fontSize:18,fontWeight:"900",marginTop:7},stock:{fontSize:11,color:"#12B76A",marginTop:4},out:{fontSize:11,color:"#D92D20",marginTop:4},add:{backgroundColor:"#1769E0",borderRadius:9,alignItems:"center",paddingVertical:9,marginTop:9},disabled:{backgroundColor:"#D0D5DD"},addText:{color:"#fff",fontWeight:"800"}});
