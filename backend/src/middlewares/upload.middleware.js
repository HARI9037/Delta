import multer from "multer";
import { validateFile } from "../lib/r2.js";
import { env } from "cloudflare:workers";

// In Workers, we use memory storage since we'll upload to R2
// Multer will store files in memory as Buffers
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => {
    const validation = validateFile(file);
    if (validation.valid) {
      cb(null, true);
    } else {
      cb(new Error(validation.error), false);
    }
  },
});

/**
 * Middleware to upload file to R2 after multer processes it
 * Usage: upload.single('fieldName'), then uploadToR2Middleware
 */
export async function uploadToR2Middleware(req, res, next) {
  if (!req.file) {
    return next();
  }

  try {
    const bucket = env.R2;
    if (!bucket) {
      throw new Error("R2 bucket not configured");
    }

    const file = req.file;
    const extension = file.mimetype.split("/")[1] || "jpg";
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}.${extension}`;
    const key = `uploads/${uniqueName}`;

    // Upload to R2
    await bucket.put(key, file.buffer, {
      httpMetadata: {
        contentType: file.mimetype,
        cacheControl: "public, max-age=31536000",
      },
      customMetadata: {
        uploadedAt: new Date().toISOString(),
        originalName: file.originalname,
      },
    });

    // Attach R2 info to request for controllers
    req.r2File = {
      key,
      url: `${new URL(env.R2_PUBLIC_URL || "").origin}/${key}`,
      originalName: file.originalname,
      mimetype: file.mimetype,
      size: file.size,
    };

    next();
  } catch (error) {
    console.error("R2 upload error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to upload file",
      error: error.message,
    });
  }
}

export { upload };