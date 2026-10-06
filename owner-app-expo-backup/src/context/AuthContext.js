import React, { createContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { loginOwner } from "../api/authApi";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { registerPushToken } from "../api/adminApi";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadUser(); }, []);

  async function loadUser() {
    try {
      const token = await AsyncStorage.getItem("token");
      const savedUser = await AsyncStorage.getItem("user");
      if (token && savedUser) setUser(JSON.parse(savedUser));
    } finally { setLoading(false); }
  }

  async function registerNotifications(){ try { if(Platform.OS === "android") await Notifications.setNotificationChannelAsync("default",{name:"default",importance:Notifications.AndroidImportance.DEFAULT}); const perm=await Notifications.requestPermissionsAsync(); if(perm.status!=="granted") return; const token=(await Notifications.getExpoPushTokenAsync()).data; await registerPushToken(token); } catch(e) {} }

  async function login(email, password) {
    const response = await loginOwner(email, password);
    if (response.role !== "ADMIN") throw new Error("This account is not an owner account.");
    await AsyncStorage.setItem("token", response.token);
    await AsyncStorage.setItem("user", JSON.stringify(response));
    setUser(response);
    registerNotifications();
  }

  async function logout() {
    await AsyncStorage.removeItem("token");
    await AsyncStorage.removeItem("user");
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}
