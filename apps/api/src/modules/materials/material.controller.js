import { asyncHandler } from "../../lib/async-handler.js";
import { success } from "../../lib/utils.js";
import {
  deleteMaterial as deleteMaterialService,
  getMaterials as getMaterialsService,
  uploadMaterial as uploadMaterialService,
} from "./material.service.js";
import {
  parseBatchMaterialParams,
  parseDeleteMaterialParams,
  parseUploadMaterialPayload,
} from "./material.validators.js";
import { auditLog } from "../../lib/audit.js";

export const getMaterials = asyncHandler(async (req, res) => {
  const result = await getMaterialsService({
    user: req.user,
    ...parseBatchMaterialParams(req.params),
  });
  return success(res, result, "Materials retrieved successfully", 200);
});

export const uploadMaterial = asyncHandler(async (req, res) => {
  const params = parseBatchMaterialParams(req.params);
  const result = await uploadMaterialService({
    user: req.user,
    ...params,
    payload: parseUploadMaterialPayload(req.body, req.file),
  });
  auditLog({
    req,
    action: "material.upload",
    entityType: "material",
    entityId: result.material?.id,
    metadata: {
      batchId: params.batchId,
      fileName: result.material?.fileName,
      fileType: result.material?.fileType,
    },
  });
  return success(res, result, "Material uploaded successfully", 201);
});

export const deleteMaterial = asyncHandler(async (req, res) => {
  const params = parseDeleteMaterialParams(req.params);
  await deleteMaterialService({ user: req.user, ...params });
  auditLog({
    req,
    action: "material.delete",
    entityType: "material",
    entityId: params.materialId,
    metadata: { batchId: params.batchId },
  });
  return success(res, null, "Material deleted successfully", 200);
});
