import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest, setUnauthorizedHandler } from "./api";
import { clearSession, saveSession } from "./storage";

function makeToken(exp = Math.floor(Date.now() / 1000) + 3_600): string {
  return `header.${btoa(JSON.stringify({ exp }))}.signature`;
}

describe("apiRequest", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
    clearSession();
  });

  afterEach(() => {
    setUnauthorizedHandler(undefined);
    vi.unstubAllGlobals();
  });

  it("attaches the owner bearer token and serializes JSON requests", async () => {
    const token = makeToken();
    saveSession({ token, name: "Store Owner", email: "itspawanyadavv@gmail.com", role: "ADMIN" });
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );

    await apiRequest("/api/example", { method: "POST", body: JSON.stringify({ active: true }) });

    const [, options] = vi.mocked(fetch).mock.calls[0];
    const headers = new Headers(options?.headers);
    expect(headers.get("Authorization")).toBe(`Bearer ${token}`);
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("returns undefined for an empty 204 response", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 204 }));
    await expect(apiRequest<void>("/api/example", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("normalizes backend validation errors", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ fields: { name: "Name is required" } }), {
        status: 400,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(apiRequest("/api/example")).rejects.toMatchObject({
      name: "ApiError",
      status: 400,
      message: "Name is required",
      fields: { name: "Name is required" },
    });
  });

  it("notifies authentication when a protected request returns 401", async () => {
    saveSession({ token: makeToken(), name: "Store Owner", email: "itspawanyadavv@gmail.com", role: "ADMIN" });
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ message: "Session expired" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      }),
    );

    await expect(apiRequest("/api/admin/dashboard")).rejects.toThrow("Session expired");
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });
});
