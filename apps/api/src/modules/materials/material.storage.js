import { imagekit } from "../../config/imagekit.js";
import { ValidationError } from "../../lib/errors.js";
import { assertBufferMatchesMime } from "../../lib/file-magic.js";
import { logger } from "../../middleware/logger.js";

function cleanFileName(file) {
  return file.originalname ? file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_") : `file_${Date.now()}`;
}

export async function uploadMaterialFile(file, batchId) {
  assertBufferMatchesMime(file.buffer, file.mimetype);
  if (!imagekit) {
    throw new ValidationError("ImageKit is not configured. Material uploads are disabled.");
  }
  
  try {
    return await imagekit.upload({
      file: file.buffer,
      fileName: cleanFileName(file),
      folder: `/lincly/${batchId}`,
      useUniqueFileName: true,
    });
  } catch (err) {
    logger.error({ err }, "ImageKit upload error");
    throw new ValidationError("Failed to upload file. Please try again.");
  }
}

export async function deleteMaterialFile(publicId) {
  if (!imagekit) return;
  
  try {
    await imagekit.deleteFile(publicId);
  } catch (err) {
    logger.error({ err }, "ImageKit delete error");
  }
}
