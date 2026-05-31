import { and, desc, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { batches, batchStudents } from "../../db/schema/batches.js";
import { batchMaterials } from "../../db/schema/materials.js";
import { users } from "../../db/schema/users.js";
import { batchTeachers, teachers, students } from "../../db/schema/index.js";

export async function findBatchByInstitute(batchId, instituteId) {
  const [batch] = await db
    .select()
    .from(batches)
    .where(and(eq(batches.id, batchId), eq(batches.instituteId, instituteId)));
  return batch || null;
}

export async function findTeacherByUserId(userId) {
  return db.query.teachers.findFirst({
    where: eq(teachers.userId, userId),
  });
}

export async function findBatchTeacherAssignment(batchId, teacherId) {
  return db.query.batchTeachers.findFirst({
    where: and(eq(batchTeachers.batchId, batchId), eq(batchTeachers.teacherId, teacherId)),
  });
}

export async function findStudentBatchEnrollment(studentId, batchId) {
  return db.query.batchStudents.findFirst({
    where: and(eq(batchStudents.batchId, batchId), eq(batchStudents.studentId, studentId)),
  });
}

export async function findStudentByUserId(userId) {
  return db.query.students.findFirst({
    where: eq(students.userId, userId),
  });
}

export async function listMaterialsByBatch(batchId) {
  return db
    .select({
      id: batchMaterials.id,
      title: batchMaterials.title,
      fileType: batchMaterials.fileType,
      fileUrl: batchMaterials.fileUrl,
      publicId: batchMaterials.publicId,
      createdAt: batchMaterials.createdAt,
      uploaderName: users.name,
      uploaderEmail: users.email,
    })
    .from(batchMaterials)
    .innerJoin(users, eq(batchMaterials.uploadedByUserId, users.id))
    .where(eq(batchMaterials.batchId, batchId))
    .orderBy(desc(batchMaterials.createdAt));
}

export async function createMaterialRecord({ batchId, instituteId, uploadedByUserId, title, fileType, fileUrl, publicId }) {
  const [material] = await db
    .insert(batchMaterials)
    .values({
      batchId,
      instituteId,
      uploadedByUserId,
      title,
      fileType,
      fileUrl,
      publicId,
    })
    .returning();
  return material;
}

export async function findMaterialInBatch(materialId, batchId) {
  const [material] = await db
    .select()
    .from(batchMaterials)
    .where(and(eq(batchMaterials.id, materialId), eq(batchMaterials.batchId, batchId)));
  return material || null;
}

export async function deleteMaterialRecord(materialId) {
  await db.delete(batchMaterials).where(eq(batchMaterials.id, materialId));
}
