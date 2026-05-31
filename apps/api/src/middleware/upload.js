import multer from "multer";
import { ValidationError } from "../lib/errors.js";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
]);

const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

// Store files in memory buffers (uploaded directly to ImageKit — no disk writes).
// IMPORTANT: With 10MB limit and concurrent uploads, memory pressure can spike.
// At scale (>20 concurrent uploads), consider streaming directly to ImageKit
// instead of buffering the entire file in Node.js memory.
const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  // NOTE: file.mimetype is supplied by the CLIENT and cannot be fully trusted.
  // This check prevents accidental wrong-format uploads from well-behaved clients.
  // For stronger validation, inspect magic bytes via the `file-type` package
  // after the buffer is received (add to material.service.js upload path).
  if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new ValidationError("Only PDF and image files (JPEG, PNG, GIF, WEBP) are allowed"), false);
  }
};

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_SIZE_BYTES,
    // Prevent clients from sending extra fields to pollute req.body.
    fields: 10,
  },
  fileFilter,
});

/** Middleware for a single file field named "file" */
export const uploadSingle = upload.single("file");
