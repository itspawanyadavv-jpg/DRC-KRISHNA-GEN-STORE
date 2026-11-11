export interface ImageUploadPartInput {
  fileName?: string | null;
  mimeType?: string | null;
}

export interface PreparedImageUploadPart {
  uri: string;
  name: string;
  type: string;
}

export interface ProductPayloadSource {
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  unit?: string | null;
  imageUrl?: string | null;
  categoryId?: number | null;
  existingProduct?: {
    reorderLevel?: number;
    maxStockLevel?: number;
    supplierName?: string | null;
  } | null;
}

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
};

const EXTENSION_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "image/heif": "heif",
};

const SUPPORTED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "image/heif",
]);

export function normalizeImageUri(rawUri: string): string {
  const trimmed = typeof rawUri === "string" ? rawUri.trim() : "";
  if (!trimmed) {
    throw new Error("No image file URI was returned by the picker. Please select the photo again.");
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    return trimmed;
  }
  return trimmed.startsWith("/") ? `file://${trimmed}` : trimmed;
}

function getExtensionFromName(value?: string | null): string | null {
  if (!value) return null;
  const clean = value.split("?")[0].split("#")[0].trim();
  const match = /\.([a-zA-Z0-9]+)$/.exec(clean);
  return match ? match[1].toLowerCase() : null;
}

export function normalizeMimeType(mimeType?: string | null, uri = "", fileName?: string | null): string {
  const raw = mimeType?.split(";")[0].trim().toLowerCase() || "";
  const canonicalRaw =
    raw === "image/jpg" || raw === "image/pjpeg"
      ? "image/jpeg"
      : raw === "image/x-png"
      ? "image/png"
      : raw;

  const uriExt = getExtensionFromName(uri);
  const nameExt = getExtensionFromName(fileName);
  const uriMime = uriExt ? MIME_BY_EXTENSION[uriExt] : undefined;
  const nameMime = nameExt ? MIME_BY_EXTENSION[nameExt] : undefined;

  // When expo-image-picker compresses an uncommon image (e.g., HEIC/BMP) into a .jpeg/.png/.webp cache file,
  // MediaHandler may keep the source mimeType while the actual exported bytes follow uriExt.
  if (uriMime && (canonicalRaw === "" || canonicalRaw === "application/octet-stream" || canonicalRaw === "image/*" || (canonicalRaw !== uriMime && SUPPORTED_MIME_TYPES.has(uriMime)))) {
    return uriMime;
  }

  if (canonicalRaw && canonicalRaw !== "application/octet-stream" && canonicalRaw !== "image/*") {
    if (SUPPORTED_MIME_TYPES.has(canonicalRaw)) {
      return canonicalRaw;
    }
    throw new Error(
      `Unsupported image format (${canonicalRaw}). Please choose a JPG, JPEG, PNG, or WebP photo.`
    );
  }

  const fallbackMime = uriMime || nameMime;
  if (fallbackMime && SUPPORTED_MIME_TYPES.has(fallbackMime)) {
    return fallbackMime;
  }

  if (uriExt || nameExt) {
    throw new Error(
      `Unsupported image extension (.${uriExt || nameExt}). Please choose a JPG, JPEG, PNG, or WebP photo.`
    );
  }

  return "image/jpeg";
}

export function prepareImageUploadPart(
  rawUri: string,
  options?: ImageUploadPartInput
): PreparedImageUploadPart {
  const uri = normalizeImageUri(rawUri);
  const type = normalizeMimeType(options?.mimeType, uri, options?.fileName);
  const expectedExt = EXTENSION_BY_MIME[type] || "jpg";

  const rawName = (options?.fileName?.trim() || uri.split("?")[0].split("/").pop() || "").trim();
  const sanitized = rawName.replace(/[^A-Za-z0-9._-]/g, "_");
  const baseWithoutExt = sanitized.replace(/\.[A-Za-z0-9]+$/, "");
  const nameExt = getExtensionFromName(sanitized);
  const nameExtMime = nameExt ? MIME_BY_EXTENSION[nameExt] : undefined;

  let name: string;
  if (sanitized && nameExt && nameExtMime === type) {
    name = sanitized;
  } else if (baseWithoutExt) {
    name = `${baseWithoutExt}.${expectedExt}`;
  } else {
    name = `product-${Date.now()}.${expectedExt}`;
  }

  return { uri, name, type };
}

export function parseUploadErrorMessage(status: number, responseText: string): string {
  let parsed: any = null;
  try {
    parsed = responseText ? JSON.parse(responseText) : null;
  } catch {
    parsed = null;
  }
  const serverMessage =
    (typeof parsed?.message === "string" && parsed.message.trim()) ||
    (typeof parsed?.error === "string" && parsed.error.trim()) ||
    "";

  if (status === 401) {
    return "Your owner session has expired. Please sign out and log back in.";
  }
  if (status === 403) {
    return "Only store owner (ADMIN) accounts can upload product photos.";
  }
  if (status === 413) {
    return "Image is too large (maximum 10 MB). Please pick a smaller image.";
  }
  return serverMessage || `Image upload failed (HTTP ${status}).`;
}

export function extractUploadedImageUrl(responseText: string): string {
  let parsed: any = null;
  try {
    parsed = responseText ? JSON.parse(responseText) : null;
  } catch {
    throw new Error("Server returned an invalid response while uploading the image.");
  }

  if (!parsed || typeof parsed.url !== "string" || !parsed.url.trim()) {
    throw new Error("Image upload succeeded on server, but no image URL was returned.");
  }

  return parsed.url.trim();
}

export function buildProductPayload(source: ProductPayloadSource) {
  const existing = source.existingProduct;
  return {
    name: source.name.trim(),
    description: source.description?.trim() || undefined,
    price: source.price,
    stock: source.stock,
    unit: source.unit?.trim() || "pcs",
    imageUrl: source.imageUrl?.trim() || undefined,
    categoryId: source.categoryId || undefined,
    reorderLevel: existing?.reorderLevel,
    maxStockLevel: existing?.maxStockLevel,
    supplierName: existing?.supplierName ?? undefined,
  };
}

