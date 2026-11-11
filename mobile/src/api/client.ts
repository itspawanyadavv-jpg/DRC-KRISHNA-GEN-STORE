import { storage } from "../utils/storage";
import { ApiErrorBody } from "../types";

export const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "https://13-206-156-137.sslip.io";

type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function setUnauthorizedListener(listener: UnauthorizedListener | null) {
  unauthorizedListener = listener;
}

export async function notifyUnauthorized(): Promise<void> {
  await storage.clearAuth();
  unauthorizedListener?.();
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  return `${BASE_URL.replace(/\/$/, "")}/${url.replace(/^\//, "")}`;
}

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(message: string, status: number, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await storage.getToken();

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers as Record<string, string>),
  };

  // If body is not FormData, default to application/json
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  if (token && !headers["Authorization"]) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const url = `${BASE_URL.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (netError: any) {
    throw new ApiError(
      `Network connection error to ${url}. Please verify your connection or server status. (${netError?.message || "timeout"})`,
      0
    );
  }

  if (response.status === 204) {
    return undefined as unknown as T;
  }

  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    if (response.status === 401 && !endpoint.includes("/recommendations")) {
      await notifyUnauthorized();
    }

    const errorBody = data as ApiErrorBody;
    const message =
      errorBody?.message ||
      errorBody?.error ||
      `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, errorBody?.fields);
  }

  return data as T;
}
