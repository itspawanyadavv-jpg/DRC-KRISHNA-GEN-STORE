import { BASE_URL, notifyUnauthorized } from "./client";
import { storage } from "../utils/storage";
import {
  extractUploadedImageUrl,
  parseUploadErrorMessage,
  prepareImageUploadPart,
} from "./mediaUploadHelpers";

export interface UploadImageOptions {
  fileName?: string | null;
  mimeType?: string | null;
  onProgress?: (progressPercent: number | null) => void;
}

const UPLOAD_TIMEOUT_MS = 45000;

export async function uploadImage(
  uri: string,
  options?: UploadImageOptions
): Promise<string> {
  const token = await storage.getToken();
  if (!token) {
    await notifyUnauthorized();
    throw new Error("Your owner session has expired. Please sign out and log back in.");
  }

  const part = prepareImageUploadPart(uri, {
    fileName: options?.fileName,
    mimeType: options?.mimeType,
  });

  const form = new FormData();
  // Use React Native's FormData { uri, name, type } specification via XMLHttpRequest
  // (NetworkingModule/OkHttp) because Expo's global fetch polyfill rejects uri FormData parts.
  form.append("file", {
    uri: part.uri,
    name: part.name,
    type: part.type,
  } as any);

  const uploadUrl = `${BASE_URL.replace(/\/$/, "")}/api/media/images`;

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    let settled = false;

    const fail = (message: string) => {
      if (settled) return;
      settled = true;
      reject(new Error(message));
    };

    xhr.open("POST", uploadUrl);
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    xhr.setRequestHeader("Accept", "application/json");
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    // Explicitly omit Content-Type so OkHttp generates the multipart boundary automatically.

    if (xhr.upload) {
      xhr.upload.onprogress = (event) => {
        if (!options?.onProgress) return;
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(100, Math.max(0, Math.round((event.loaded / event.total) * 100)));
          options.onProgress(pct);
        } else {
          options.onProgress(null);
        }
      };
    }

    xhr.onload = async () => {
      if (settled) return;
      const status = xhr.status || 0;
      const bodyText = typeof xhr.responseText === "string" ? xhr.responseText : "";

      if (status >= 200 && status < 300) {
        try {
          options?.onProgress?.(100);
          const url = extractUploadedImageUrl(bodyText);
          settled = true;
          resolve(url);
        } catch (err: any) {
          fail(err?.message || "Invalid response from image upload server.");
        }
        return;
      }

      if (status === 401) {
        await notifyUnauthorized().catch(() => {});
      }
      fail(parseUploadErrorMessage(status, bodyText));
    };

    xhr.onerror = () => {
      fail(
        "Network error while uploading the photo. Please check your internet connection and try again."
      );
    };

    xhr.ontimeout = () => {
      fail("Image upload timed out. Please check your internet connection or choose a smaller photo.");
    };

    xhr.onabort = () => {
      fail("Image upload was canceled.");
    };

    try {
      xhr.send(form as any);
    } catch (err: any) {
      fail(err?.message || "Could not start image upload request.");
    }
  });
}
