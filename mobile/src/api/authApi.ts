import { apiRequest } from "./client";
import { AuthResponse } from "../types";

export const authApi = {
  login: (email: string, password: string) =>
    apiRequest<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  loginWithGoogle: (idToken?: string, accessToken?: string) =>
    apiRequest<AuthResponse>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ idToken, accessToken }),
    }),

  register: (name: string, email: string, phone: string, password: string) =>
    apiRequest<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, phone, password }),
    }),

  forgotPassword: (email: string) =>
    apiRequest<void>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, newPassword: string) =>
    apiRequest<void>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest<void>("/api/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }),
};
