import AsyncStorage from "@react-native-async-storage/async-storage";

// Android Emulator -> your PC's localhost.
// Real phone -> replace with your PC's LAN IP, e.g. http://192.168.1.10:8080
export const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:8080";
export const resolveMediaUrl = (url) => url && url.startsWith("/") ? `${BASE_URL}${url}` : url;

export async function apiRequest(endpoint, options = {}) {
  const token = await AsyncStorage.getItem("token");
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || `Request failed: ${response.status}`);
  return data;
}
