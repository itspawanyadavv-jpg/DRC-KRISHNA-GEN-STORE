import { apiRequest } from "./api";
export const login = (email, password) => apiRequest("/api/auth/login", {
  method: "POST", body: JSON.stringify({ email, password })
});
export const register = (name, email, phone, password) => apiRequest("/api/auth/register", {
  method: "POST", body: JSON.stringify({ name, email, phone, password })
});

export const forgotPassword = (email) => apiRequest("/api/auth/forgot-password", {method:"POST", body:JSON.stringify({email})});
export const resetPassword = (token,newPassword) => apiRequest("/api/auth/reset-password", {method:"POST", body:JSON.stringify({token,newPassword})});
