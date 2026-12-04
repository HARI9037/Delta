import { env } from "cloudflare:workers";

// Allowed image MIME types
const ALLOWED_MIMES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

/**
 * Upload a file to R2
 * @param {File|Blob} file - The file to upload
 * @param {string} key - The R2 object key (path)
 * @param {Object} options - Additional options
 * @returns {Promise<{url: string, key: string}>}
 */
export async function uploadToR2(file, key, options = {}) {
  const bucket = env.R2;
  if (!bucket) {
    throw new Error("R2 bucket binding not found");
  }

  // Validate file type
  const mimeType = file.type || options.contentType;
  if (!ALLOWED_MIMES[mimeType]) {
    throw new Error("Only image files (JPG, PNG, WEBP, GIF) are allowed");
  }

  // Validate file size
  const size = file.size || options.size;
  if (size > MAX_FILE_SIZE) {
    throw new Error("File size exceeds 2 MB limit");
  }

  // Generate unique filename if not provided
  const finalKey = key || `uploads/${Date.now()}-${Math.random().toString(36).slice(2)}.${ALLOWED_MIMES[mimeType]}`;

  // Upload to R2
  await bucket.put(finalKey, file, {
    httpMetadata: {
      contentType: mimeType,
      cacheControl: "public, max-age=31536000",
    },
    customMetadata: {
      uploadedAt: new Date().toISOString(),
      originalName: options.originalName || "unknown",
    },
  });

  // Return public URL (if bucket has public access) or signed URL
  // For now, return the key - the frontend can construct the URL
  const publicUrl = `${new URL(env.R2_PUBLIC_URL || "").origin}/${finalKey}`;

  return {
    url: publicUrl,
    key: finalKey,
  };
}

/**
 * Delete a file from R2
 * @param {string} key - The R2 object key
 * @returns {Promise<boolean>}
 */
export async function deleteFromR2(key) {
  const bucket = env.R2;
  if (!bucket) {
    throw new Error("R2 bucket binding not found");
  }

  await bucket.delete(key);
  return true;
}

/**
 * Generate a signed URL for private R2 objects
 * @param {string} key - The R2 object key
 * @param {number} expirySeconds - URL expiry in seconds (default: 1 hour)
 * @returns {Promise<string>}
 */
export async function getSignedUrl(key, expirySeconds = 3600) {
  const bucket = env.R2;
  if (!bucket) {
    throw new Error("R2 bucket binding not found");
  }

  // R2 doesn't have native signed URLs in Workers yet
  // This would need a separate Worker endpoint or use Cloudflare's signed URL feature
  // For now, return the public URL if bucket is public
  return `${new URL(env.R2_PUBLIC_URL || "").origin}/${key}`;
}

/**
 * Validate file from multipart form data
 * @param {File} file - The uploaded file
 * @returns {Object} Validation result
 */
export function validateFile(file) {
  if (!file) {
    return { valid: false, error: "No file provided" };
  }

  if (!ALLOWED_MIMES[file.type]) {
    return { valid: false, error: "Only image files (JPG, PNG, WEBP, GIF) are allowed" };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: "File size exceeds 2 MB limit" };
  }

  return { valid: true };
}