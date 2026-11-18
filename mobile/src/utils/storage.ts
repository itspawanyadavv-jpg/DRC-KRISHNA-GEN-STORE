import AsyncStorage from "@react-native-async-storage/async-storage";
import { AuthResponse, Role } from "../types";

const TOKEN_KEY = "@drc_token";
const USER_KEY = "@drc_user";
const ACTIVE_ROLE_KEY = "@drc_active_role";

export const storage = {
  async getToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async setToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } catch (e) {
      console.warn("Error storing token", e);
    }
  },

  async removeToken(): Promise<void> {
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
    } catch (e) {
      console.warn("Error removing token", e);
    }
  },

  async getUser(): Promise<AuthResponse | null> {
    try {
      const data = await AsyncStorage.getItem(USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async setUser(user: AuthResponse): Promise<void> {
    try {
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) {
      console.warn("Error storing user", e);
    }
  },

  async removeUser(): Promise<void> {
    try {
      await AsyncStorage.removeItem(USER_KEY);
    } catch (e) {
      console.warn("Error removing user", e);
    }
  },

  async getActiveRole(): Promise<Role | null> {
    try {
      return (await AsyncStorage.getItem(ACTIVE_ROLE_KEY)) as Role | null;
    } catch {
      return null;
    }
  },

  async setActiveRole(role: Role): Promise<void> {
    try {
      await AsyncStorage.setItem(ACTIVE_ROLE_KEY, role);
    } catch (e) {
      console.warn("Error storing active role", e);
    }
  },

  async clearAuth(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY, ACTIVE_ROLE_KEY]);
    } catch (e) {
      console.warn("Error clearing auth", e);
    }
  },
};
