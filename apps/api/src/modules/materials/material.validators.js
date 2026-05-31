import { ValidationError } from "../../lib/errors.js";

export function parseBatchMaterialParams(params) {
  if (!params.batchId) throw new ValidationError("batchId is required");
  return { batchId: params.batchId };
}

export function parseDeleteMaterialParams(params) {
  if (!params.batchId || !params.materialId) {
    throw new ValidationError("batchId and materialId are required");
  }
  return { batchId: params.batchId, materialId: params.materialId };
}

export function parseUploadMaterialPayload(body, file) {
  const title = body?.title?.trim();

  if (!title) throw new ValidationError("Title is required");
  if (title.length > 255) throw new ValidationError("Title must be at most 255 characters");
  if (!file) throw new ValidationError("File is required");

  return {
    title,
    file,
    fileType: file.mimetype === "application/pdf" ? "pdf" : "image",
  };
}
