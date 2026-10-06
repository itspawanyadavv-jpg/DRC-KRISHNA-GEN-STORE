import type { AuthResponse } from "../types";

const TOKEN_KEY = "drc.owner.token";
const USER_KEY = "drc.owner.user";

function decodeJwtPayload(token: string): { exp?: number } | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = decodeURIComponent(
      atob(normalized)
        .split("")
        .map(
          (character) =>
            `%${character.charCodeAt(0).toString(16).padStart(2, "0")}`,
        )
        .join(""),
    );
    return JSON.parse(decoded) as { exp?: number };
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  return !payload?.exp || payload.exp * 1000 <= Date.now();
}

export function loadSession(): AuthResponse | null {
  try {
    const token = localStorage.getItem(TOKEN_KEY);
    const serializedUser = localStorage.getItem(USER_KEY);
    if (!token || !serializedUser || isTokenExpired(token)) {
      clearSession();
      return null;
    }
    const user = JSON.parse(serializedUser) as Omit<AuthResponse, "token">;
    if (user.role !== "ADMIN") {
      clearSession();
      return null;
    }
    return { ...user, token };
  } catch {
    clearSession();
    return null;
  }
}

export function saveSession(session: AuthResponse): void {
  localStorage.setItem(TOKEN_KEY, session.token);
  localStorage.setItem(
    USER_KEY,
    JSON.stringify({
      name: session.name,
      email: session.email,
      role: session.role,
    }),
  );
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}
