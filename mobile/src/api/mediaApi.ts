import { BASE_URL } from "./client";
import { storage } from "../utils/storage";

export async function uploadImage(uri: string): Promise<string> {
  const token = await storage.getToken();
  const form = new FormData();

  const filename = uri.split("/").pop() || `product-${Date.now()}.jpg`;
  const match = /\.(\w+)$/.exec(filename);
  const type = match ? `image/${match[1]}` : `image/jpeg`;

  // React Native FormData file specification
  form.append("file", {
    uri,
    name: filename,
    type,
  } as any);

  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL.replace(/\/$/, "")}/api/media/images`, {
    method: "POST",
    headers,
    body: form,
  });

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.message || `Image upload failed: ${response.status}`);
  }

  return data.url;
}
