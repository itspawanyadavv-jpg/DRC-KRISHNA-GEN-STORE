import React, { createContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { login as loginApi, register as registerApi } from "../api/authApi";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { registerPushToken } from "../api/storeApi";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        const saved = await AsyncStorage.getItem("user");
        if (token && saved) setUser(JSON.parse(saved));
      } finally { setLoading(false); }
    })();
  }, []);

  async function save(response) {
    await AsyncStorage.setItem("token", response.token);
    await AsyncStorage.setItem("user", JSON.stringify(response));
    setUser(response);
  }
  async function registerNotifications(){ try { if(Platform.OS === "android") await Notifications.setNotificationChannelAsync("default",{name:"default",importance:Notifications.AndroidImportance.DEFAULT}); const perm=await Notifications.requestPermissionsAsync(); if(perm.status!=="granted") return; const token=(await Notifications.getExpoPushTokenAsync()).data; await registerPushToken(token); } catch(e) {} }
  async function login(email, password) { await save(await loginApi(email, password)); registerNotifications(); }
  async function register(name, email, phone, password) {
    await save(await registerApi(name, email, phone, password)); registerNotifications();
  }
  async function logout() {
    await AsyncStorage.multiRemove(["token", "user"]);
    setUser(null);
  }
  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>
    {children}
  </AuthContext.Provider>;
}
