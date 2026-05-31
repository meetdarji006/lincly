import { NotFoundError, ForbiddenError } from "../../lib/errors.js";
import { requireInstituteId } from "../../lib/tenant.js";
import { assertCanDeleteMaterial, assertCanUploadMaterial } from "./material.permissions.js";
import {
  createMaterialRecord,
  deleteMaterialRecord,
  findBatchByInstitute,
  findMaterialInBatch,
  listMaterialsByBatch,
  findStudentByUserId,
  findStudentBatchEnrollment,
} from "./material.repository.js";
import { serializeMaterial, serializeMaterials } from "./material.serializer.js";
import { deleteMaterialFile, uploadMaterialFile } from "./material.storage.js";
import { ROLES } from "@lincly/shared";

async function assertBatchExists(batchId, instituteId) {
  const batch = await findBatchByInstitute(batchId, instituteId);
  if (!batch) throw new NotFoundError("Batch not found or unauthorized");
  return batch;
}

export async function getMaterials({ user, batchId }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);

  if (user.role === ROLES.STUDENT) {
    const student = await findStudentByUserId(user.id);
    if (!student) throw new ForbiddenError("Student profile not found");

    const enrollment = await findStudentBatchEnrollment(student.id, batchId);
    if (!enrollment) throw new ForbiddenError("Not enrolled in this batch");
  }

  return serializeMaterials(await listMaterialsByBatch(batchId));
}

export async function uploadMaterial({ user, batchId, payload }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);
  await assertCanUploadMaterial(user, batchId);

  const upload = await uploadMaterialFile(payload.file, batchId);
  const material = await createMaterialRecord({
    batchId,
    instituteId,
    uploadedByUserId: user.id,
    title: payload.title,
    fileType: payload.fileType,
    fileUrl: upload.url,
    publicId: upload.fileId,
  });

  return serializeMaterial(material);
}

export async function deleteMaterial({ user, batchId, materialId }) {
  const instituteId = requireInstituteId(user);
  await assertBatchExists(batchId, instituteId);

  const material = await findMaterialInBatch(materialId, batchId);
  if (!material) throw new NotFoundError("Material not found");

  assertCanDeleteMaterial(user, material);
  await deleteMaterialFile(material.publicId);
  await deleteMaterialRecord(materialId);
}
