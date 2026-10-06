import { describe, expect, it, vi } from "vitest";
import { clearSession, isTokenExpired, loadSession, saveSession } from "./storage";

function token(exp: number) {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${encode({ alg: "none" })}.${encode({ exp })}.signature`;
}

describe("session storage", () => {
  it("restores an unexpired session", () => {
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    saveSession({ token: token(1_800_000_000), name: "Krishna", email: "k@example.com", role: "CUSTOMER" });
    expect(loadSession()).toMatchObject({ name: "Krishna", email: "k@example.com" });
  });

  it("rejects and clears an expired token", () => {
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const expired = token(1_700_000_000);
    saveSession({ token: expired, name: "Krishna", email: "k@example.com", role: "CUSTOMER" });
    expect(isTokenExpired(expired)).toBe(true);
    expect(loadSession()).toBeNull();
  });

  it("clears the complete session", () => {
    saveSession({ token: token(1_900_000_000), name: "Krishna", email: "k@example.com", role: "CUSTOMER" });
    clearSession();
    expect(loadSession()).toBeNull();
  });
});
