import { describe, expect, it } from "vitest";
import { getToken, isTokenExpired, loadSession, saveSession } from "./storage";

function makeToken(exp: number): string {
  return `header.${btoa(JSON.stringify({ exp }))}.signature`;
}

describe("owner session storage", () => {
  it("restores a valid administrator session", () => {
    const token = makeToken(Math.floor(Date.now() / 1000) + 3_600);
    saveSession({ token, name: "Store Owner", email: "itspawanyadavv@gmail.com", role: "ADMIN" });

    expect(loadSession()).toEqual({
      token,
      name: "Store Owner",
      email: "itspawanyadavv@gmail.com",
      role: "ADMIN",
    });
  });

  it("clears expired sessions", () => {
    const token = makeToken(Math.floor(Date.now() / 1000) - 1);
    saveSession({ token, name: "Store Owner", email: "itspawanyadavv@gmail.com", role: "ADMIN" });

    expect(isTokenExpired(token)).toBe(true);
    expect(loadSession()).toBeNull();
    expect(getToken()).toBeNull();
  });

  it("rejects customer accounts in the owner application", () => {
    const token = makeToken(Math.floor(Date.now() / 1000) + 3_600);
    saveSession({ token, name: "Customer", email: "customer@example.com", role: "CUSTOMER" });

    expect(loadSession()).toBeNull();
    expect(getToken()).toBeNull();
  });
});
