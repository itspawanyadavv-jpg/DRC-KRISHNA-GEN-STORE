import React, { useContext } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthContext } from "../context/AuthContext";
import LoginScreen from "../screens/LoginScreen";
import DashboardScreen from "../screens/DashboardScreen";
import ProductsScreen from "../screens/ProductsScreen";
import OrdersScreen from "../screens/OrdersScreen";

const Stack=createNativeStackNavigator();
export default function AppNavigator(){
 const {user,loading}=useContext(AuthContext);
 if(loading)return null;
 return <NavigationContainer><Stack.Navigator screenOptions={{headerShown:false}}>
 {!user?<Stack.Screen name="Login" component={LoginScreen}/>:<>
  <Stack.Screen name="Dashboard" component={DashboardScreen}/>
  <Stack.Screen name="Products" component={ProductsScreen}/>
  <Stack.Screen name="Orders" component={OrdersScreen}/>
 </>}
 </Stack.Navigator></NavigationContainer>;
}
