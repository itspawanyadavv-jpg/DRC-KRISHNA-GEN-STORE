import React, { useContext, useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator, RefreshControl, Alert } from "react-native";
import { AuthContext } from "../context/AuthContext";
import { getDashboard } from "../api/adminApi";

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useContext(AuthContext);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadDashboard() {
    try { setDashboard(await getDashboard()); }
    catch (error) { Alert.alert("Dashboard Error", error.message || "Unable to load dashboard."); }
    finally { setLoading(false); setRefreshing(false); }
  }
  useEffect(() => { loadDashboard(); }, []);
  async function refresh() { setRefreshing(true); await loadDashboard(); }

  if (loading) return <View style={styles.loading}><ActivityIndicator size="large" color="#1769E0"/><Text style={styles.loadingText}>Loading dashboard...</Text></View>;

  return <View style={styles.container}>
    <View style={styles.header}><View><Text style={styles.welcome}>Welcome back</Text><Text style={styles.ownerName}>{user?.name || "Store Owner"}</Text></View><TouchableOpacity style={styles.logoutButton} onPress={logout}><Text style={styles.logoutText}>Logout</Text></TouchableOpacity></View>
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh}/>}>
      <Text style={styles.title}>Store Dashboard</Text>
      <View style={styles.grid}>
        <StatCard icon="💰" title="Today's Sales" value={formatMoney(dashboard?.todaySales)}/>
        <StatCard icon="📦" title="Orders Today" value={dashboard?.todayOrders ?? 0}/>
        <StatCard icon="⏳" title="Pending Orders" value={dashboard?.pendingOrders ?? 0}/>
        <StatCard icon="🛒" title="Products" value={dashboard?.totalProducts ?? 0}/>
        <StatCard icon="⚠️" title="Low Stock" value={dashboard?.lowStockProducts ?? 0}/>
        <StatCard icon="❌" title="Out of Stock" value={dashboard?.outOfStockProducts ?? 0}/>
      </View>
      <View style={styles.section}><Text style={styles.sectionTitle}>Quick Actions</Text><View style={styles.actions}><ActionButton icon="📦" text="Orders" onPress={() => navigation.navigate("Orders")}/><ActionButton icon="🛒" text="Products" onPress={() => navigation.navigate("Products")}/><ActionButton icon="📊" text="Products" onPress={() => navigation.navigate("Products")}/><ActionButton icon="💳" text="Orders" onPress={() => navigation.navigate("Orders")}/></View></View>
      <View style={styles.section}><Text style={styles.sectionTitle}>Store Status</Text><View style={styles.statusRow}><View style={styles.statusDot}/><Text style={styles.statusText}>Store is operational</Text></View></View>
    </ScrollView>
  </View>;
}
function StatCard({icon,title,value}) { return <View style={styles.card}><Text style={styles.cardIcon}>{icon}</Text><Text style={styles.cardValue}>{value}</Text><Text style={styles.cardTitle}>{title}</Text></View>; }
function ActionButton({icon,text,onPress}) { return <TouchableOpacity style={styles.actionButton} onPress={onPress}><Text style={styles.actionIcon}>{icon}</Text><Text style={styles.actionText}>{text}</Text></TouchableOpacity>; }
function formatMoney(value) { return `₹${Number(value || 0).toLocaleString("en-IN",{maximumFractionDigits:2})}`; }
const styles=StyleSheet.create({container:{flex:1,backgroundColor:"#F5F7FA"},loading:{flex:1,alignItems:"center",justifyContent:"center",backgroundColor:"#F5F7FA"},loadingText:{marginTop:12,color:"#667085"},header:{backgroundColor:"#0F1F35",paddingTop:55,paddingBottom:22,paddingHorizontal:20,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},welcome:{color:"#AAB8C8",fontSize:13},ownerName:{color:"#FFF",fontSize:21,fontWeight:"800",marginTop:3},logoutButton:{borderWidth:1,borderColor:"#5279A5",borderRadius:10,paddingHorizontal:13,paddingVertical:8},logoutText:{color:"#FFF",fontWeight:"700"},content:{padding:20,paddingBottom:40},title:{color:"#101828",fontSize:27,fontWeight:"800",marginBottom:20},grid:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between"},card:{width:"48%",backgroundColor:"#FFF",borderRadius:18,padding:17,marginBottom:14,elevation:2},cardIcon:{fontSize:24},cardValue:{color:"#101828",fontSize:23,fontWeight:"800",marginTop:10},cardTitle:{color:"#667085",fontSize:13,marginTop:5},section:{backgroundColor:"#FFF",borderRadius:18,padding:20,marginTop:8,marginBottom:15},sectionTitle:{color:"#101828",fontSize:19,fontWeight:"800",marginBottom:15},actions:{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between"},actionButton:{width:"48%",borderWidth:1,borderColor:"#E4E7EC",borderRadius:14,padding:15,marginBottom:10},actionIcon:{fontSize:22},actionText:{color:"#344054",fontWeight:"700",marginTop:8},statusRow:{flexDirection:"row",alignItems:"center"},statusDot:{width:10,height:10,borderRadius:5,backgroundColor:"#12B76A",marginRight:9},statusText:{color:"#344054",fontWeight:"600"}});
