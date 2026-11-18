import React, { createContext, useContext, useEffect, useState } from "react";
import { AuthResponse, Role } from "../types";
import { storage } from "../utils/storage";
import { authApi } from "../api/authApi";
import { setUnauthorizedListener } from "../api/client";

interface AuthContextType {
  user: AuthResponse | null;
  role: Role | null;
  activeRole: Role | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string, preferredRole?: Role) => Promise<AuthResponse>;
  loginWithGoogle: (idToken?: string, accessToken?: string, preferredRole?: Role) => Promise<AuthResponse>;
  register: (name: string, email: string, phone: string, password: string) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  switchMode: (mode: Role) => Promise<void>;
  setActiveRole: (mode: Role) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthResponse | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [activeRole, setActiveRoleState] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  async function loadStoredAuth() {
    try {
      const storedToken = await storage.getToken();
      const storedUser = await storage.getUser();
      const storedActiveRole = await storage.getActiveRole();
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(storedUser);
        setActiveRoleState(storedActiveRole || storedUser.role);
      } else {
        setToken(null);
        setUser(null);
        setActiveRoleState(null);
      }
    } catch (e) {
      console.warn("Failed to load auth:", e);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    setUnauthorizedListener(() => {
      setToken(null);
      setUser(null);
      setActiveRoleState(null);
    });
    loadStoredAuth();
    return () => {
      setUnauthorizedListener(null);
    };
  }, []);

  async function switchMode(mode: Role): Promise<void> {
    await storage.setActiveRole(mode);
    setActiveRoleState(mode);
  }

  async function login(email: string, password: string, preferredRole?: Role): Promise<AuthResponse> {
    const res = await authApi.login(email, password);
    const chosenRole = preferredRole || res.role;
    await storage.setToken(res.token);
    await storage.setUser(res);
    await storage.setActiveRole(chosenRole);
    setToken(res.token);
    setUser(res);
    setActiveRoleState(chosenRole);
    return res;
  }

  async function loginWithGoogle(idToken?: string, accessToken?: string, preferredRole?: Role): Promise<AuthResponse> {
    const res = await authApi.loginWithGoogle(idToken, accessToken);
    const chosenRole = preferredRole || res.role;
    await storage.setToken(res.token);
    await storage.setUser(res);
    await storage.setActiveRole(chosenRole);
    setToken(res.token);
    setUser(res);
    setActiveRoleState(chosenRole);
    return res;
  }

  async function register(
    name: string,
    email: string,
    phone: string,
    password: string
  ): Promise<AuthResponse> {
    const res = await authApi.register(name, email, phone, password);
    await storage.setToken(res.token);
    await storage.setUser(res);
    await storage.setActiveRole("CUSTOMER");
    setToken(res.token);
    setUser(res);
    setActiveRoleState("CUSTOMER");
    return res;
  }

  async function logout(): Promise<void> {
    await storage.clearAuth();
    setToken(null);
    setUser(null);
    setActiveRoleState(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        activeRole,
        token,
        isLoading,
        login,
        loginWithGoogle,
        register,
        logout,
        refreshAuth: loadStoredAuth,
        switchMode,
        setActiveRole: (role: Role) => {
          storage.setActiveRole(role);
          setActiveRoleState(role);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
