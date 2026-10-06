import { describe, expect, it, vi } from "vitest";
import { ApiError, apiRequest, setUnauthorizedHandler } from "./api";
import { saveSession } from "./storage";

const session = {
  token: "header.payload.signature",
  name: "Test Customer",
  email: "customer@example.com",
  role: "CUSTOMER" as const,
};

describe("apiRequest", () => {
  it("attaches the stored bearer token and parses JSON", async () => {
    saveSession(session);
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ value: 42 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest<{ value: number }>("/api/example")).resolves.toEqual({ value: 42 });
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(request.headers).get("Authorization")).toBe(`Bearer ${session.token}`);
  });

  it("returns undefined for an empty successful response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
    await expect(apiRequest<void>("/api/empty")).resolves.toBeUndefined();
  });

  it("normalizes validation errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "Validation failed", fields: { phone: "Phone must be 10 digits" } }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }),
    ));

    const error = await apiRequest("/api/example").catch((caught) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ message: "Validation failed", status: 400, fields: { phone: "Phone must be 10 digits" } });
  });

  it("notifies auth when a protected request returns 401", async () => {
    saveSession(session);
    const unauthorized = vi.fn();
    setUnauthorizedHandler(unauthorized);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));

    await expect(apiRequest("/api/cart")).rejects.toMatchObject({ status: 401 });
    expect(unauthorized).toHaveBeenCalledOnce();
    setUnauthorizedHandler(undefined);
  });
});
