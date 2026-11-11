import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeImageUri,
  normalizeMimeType,
  prepareImageUploadPart,
  parseUploadErrorMessage,
  extractUploadedImageUrl,
  buildProductPayload,
} from "../src/api/mediaUploadHelpers.ts";

test("normalizeImageUri handles file://, content://, bare absolute paths, and empty values", () => {
  assert.equal(normalizeImageUri("file:///data/user/0/app/cache/a.jpg"), "file:///data/user/0/app/cache/a.jpg");
  assert.equal(
    normalizeImageUri("content://media/picker/0/media/101"),
    "content://media/picker/0/media/101"
  );
  assert.equal(
    normalizeImageUri("/data/user/0/app/cache/photo.png"),
    "file:///data/user/0/app/cache/photo.png"
  );
  assert.throws(() => normalizeImageUri(""), /No image file URI/);
  assert.throws(() => normalizeImageUri("   "), /No image file URI/);
});

test("prepareImageUploadPart supports JPG, JPEG, PNG, and WebP cleanly", () => {
  const jpg = prepareImageUploadPart("file:///cache/img1.jpg", {
    fileName: "IMG 01 (final).jpg",
    mimeType: "image/jpg",
  });
  assert.deepEqual(jpg, {
    uri: "file:///cache/img1.jpg",
    name: "IMG_01__final_.jpg",
    type: "image/jpeg",
  });

  const jpeg = prepareImageUploadPart("content://media/external/images/media/42", {
    fileName: "product_photo.jpeg",
    mimeType: "image/pjpeg",
  });
  assert.deepEqual(jpeg, {
    uri: "content://media/external/images/media/42",
    name: "product_photo.jpeg",
    type: "image/jpeg",
  });

  const png = prepareImageUploadPart("content://media/picker/100", {
    mimeType: "image/x-png",
  });
  assert.equal(png.type, "image/png");
  assert.match(png.name, /\.png$/);

  const webp = prepareImageUploadPart("file:///cache/photo.webp", {
    fileName: "snack-pack",
    mimeType: "image/webp",
  });
  assert.deepEqual(webp, {
    uri: "file:///cache/photo.webp",
    name: "snack-pack.webp",
    type: "image/webp",
  });
});

test("prepareImageUploadPart handles compressed cache URI when original file was HEIC/unknown", () => {
  const heicCompressedToJpeg = prepareImageUploadPart("file:///cache/ImagePicker/out.jpeg", {
    fileName: "IMG_9999.HEIC",
    mimeType: "image/heic",
  });
  assert.equal(heicCompressedToJpeg.type, "image/jpeg");
  assert.equal(heicCompressedToJpeg.name, "IMG_9999.jpg");

  const octetWebp = prepareImageUploadPart("content://media/picker/55", {
    fileName: "banner.webp",
    mimeType: "application/octet-stream",
  });
  assert.equal(octetWebp.type, "image/webp");
  assert.equal(octetWebp.name, "banner.webp");
});

test("normalizeMimeType rejects unsupported non-image MIME types and extensions", () => {
  assert.throws(
    () => prepareImageUploadPart("file:///cache/doc.pdf", { fileName: "doc.pdf", mimeType: "application/pdf" }),
    /Unsupported image/
  );
  assert.throws(
    () => normalizeMimeType("text/plain", "file:///cache/notes.txt", "notes.txt"),
    /Unsupported image/
  );
});

test("parseUploadErrorMessage maps auth, payload size, and server JSON errors clearly", () => {
  assert.match(parseUploadErrorMessage(401, "{}"), /session has expired/i);
  assert.match(parseUploadErrorMessage(403, "{}"), /ADMIN/i);
  assert.match(parseUploadErrorMessage(413, "{}"), /10 MB/i);
  assert.equal(
    parseUploadErrorMessage(400, JSON.stringify({ message: "Image must be 10 MB or smaller" })),
    "Image must be 10 MB or smaller"
  );
  assert.equal(parseUploadErrorMessage(502, "Bad Gateway"), "Image upload failed (HTTP 502).");
});

test("extractUploadedImageUrl validates response payload strictly", () => {
  assert.equal(
    extractUploadedImageUrl(JSON.stringify({ url: "/uploads/abc.png", name: "abc.png" })),
    "/uploads/abc.png"
  );
  assert.throws(() => extractUploadedImageUrl("<html>502</html>"), /invalid response/i);
  assert.throws(() => extractUploadedImageUrl(JSON.stringify({ name: "abc.png" })), /no image URL/i);
});

test("buildProductPayload preserves existing product details when updating product image", () => {
  const updated = buildProductPayload({
    name: "Aashirvaad Atta",
    description: "5 kg pack",
    price: 265,
    stock: 40,
    unit: "5 kg",
    imageUrl: "/uploads/new-photo.webp",
    categoryId: 3,
    existingProduct: {
      reorderLevel: 15,
      maxStockLevel: 120,
      supplierName: "ITC Distributors",
    },
  });

  assert.deepEqual(updated, {
    name: "Aashirvaad Atta",
    description: "5 kg pack",
    price: 265,
    stock: 40,
    unit: "5 kg",
    imageUrl: "/uploads/new-photo.webp",
    categoryId: 3,
    reorderLevel: 15,
    maxStockLevel: 120,
    supplierName: "ITC Distributors",
  });
});

