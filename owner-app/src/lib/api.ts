import type { ApiErrorBody } from "../types";
import { getToken } from "./storage";

const configuredBaseUrl = import.meta.env.VITE_API_URL?.trim() ?? "";
export const API_BASE_URL = configuredBaseUrl.replace(/\/$/, "");

let unauthorizedHandler: (() => void) | undefined;

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function setUnauthorizedHandler(handler?: () => void): void {
  unauthorizedHandler = handler;
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers);
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });
  const contentType = response.headers.get("content-type") ?? "";
  const body = contentType.includes("application/json")
    ? ((await response.json().catch(() => null)) as ApiErrorBody | T | null)
    : null;

  if (!response.ok) {
    const errorBody = (body ?? {}) as ApiErrorBody;
    const firstFieldError = errorBody.fields
      ? Object.values(errorBody.fields)[0]
      : undefined;
    const message =
      errorBody.message ||
      errorBody.error ||
      firstFieldError ||
      `Request failed: ${response.status}`;
    if (response.status === 401 && token) unauthorizedHandler?.();
    throw new ApiError(message, response.status, errorBody.fields);
  }
  return (body ?? undefined) as T;
}

export function resolveMediaUrl(value?: string | null): string | undefined {
  if (!value) return undefined;
  if (/^https?:\/\//i.test(value)) return value;
  return `${API_BASE_URL}${value}`;
}
