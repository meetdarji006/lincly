import { randomBytes } from "crypto";
import { ConflictError, NotFoundError } from "../../lib/errors.js";
import { hashPassword } from "../../lib/password.js";
import { requireInstituteId } from "../../lib/tenant.js";
import { checkPlanLimitForInstitute } from "../payments/payment.service.js";
import { serializeStudentCreateResult } from "./student.serializer.js";
import { findBatchByInstitute } from "../batches/batch.repository.js";
import { invalidateMeCache } from "../auth/auth.service.js";
import {
  createStudentProfile,
  findStudentByInstitute,
  findUserByEmail,
  listStudentsWithBatches,
  updateStudentAndUser,
  countStudents,
  countBatchStudents,
  listBatchStudentsPage,
} from "./student.repository.js";

export async function createStudent({ user, payload }) {
  const instituteId = requireInstituteId(user);
  const currentStudentCount = await countStudents({ instituteId });
  await checkPlanLimitForInstitute(instituteId, { students: currentStudentCount });

  if (await findUserByEmail(payload.email)) throw new ConflictError("Email is already registered");

  const tempPassword = randomBytes(12).toString("hex");

  const result = await createStudentProfile({
    instituteId,
    userData: { name: payload.name, email: payload.email },
    passwordHash: await hashPassword(tempPassword),
    studentData: {
      phone: payload.phone,
      parentName: payload.parentName,
      parentPhone: payload.parentPhone,
      standard: payload.standard,
      address: payload.address,
      dateOfBirth: payload.dateOfBirth ? new Date(payload.dateOfBirth) : null,
    },
  });

  return { ...serializeStudentCreateResult(result), tempPassword };
}

export async function updateStudent({ user, studentId, payload }) {
  const instituteId = requireInstituteId(user);
  const student = await findStudentByInstitute(studentId, instituteId);
  if (!student) throw new NotFoundError("Student not found");

  if (payload.email) {
    const existingUser = await findUserByEmail(payload.email);
    if (existingUser && existingUser.id !== student.userId) throw new ConflictError("Email is already registered");
  }

  const userUpdates = {};
  if (payload.name !== undefined) userUpdates.name = payload.name;
  if (payload.email !== undefined) userUpdates.email = payload.email;
  if (payload.isActive !== undefined) userUpdates.isActive = payload.isActive;

  const studentUpdates = {};
  if (payload.phone !== undefined) studentUpdates.phone = payload.phone;
  if (payload.parentName !== undefined) studentUpdates.parentName = payload.parentName;
  if (payload.parentPhone !== undefined) studentUpdates.parentPhone = payload.parentPhone;
  if (payload.standard !== undefined) studentUpdates.standard = payload.standard;

  await updateStudentAndUser({ studentId, userId: student.userId, userUpdates, studentUpdates });
  invalidateMeCache(student.userId);
}

export async function listStudents({ user, query }) {
  const instituteId = user.instituteId;
  if (!instituteId) return { students: [], total: 0, page: 1, totalPages: 0 };

  const teacherId = user.role === "teacher" ? user.id : undefined;

  const total = query.useKeyset
    ? null
    : await countStudents({ instituteId, search: query.search, teacherId });

  let students = [];
  students = await listStudentsWithBatches({
    instituteId,
    search: query.search,
    limit: query.limit,
    offset: query.offset,
    teacherId,
    cursorName: query.cursorName,
    cursorId: query.cursorId,
    useKeyset: query.useKeyset,
  });

  const last = students[students.length - 1];
  const nextCursor =
    last && students.length === query.limit
      ? `${encodeURIComponent(last.name)}|${last.id}`
      : null;

  return {
    students,
    total: total ?? students.length,
    page: query.page,
    limit: query.limit,
    totalPages: total != null ? Math.ceil(total / query.limit) : null,
    nextCursor,
  };
}

export async function listBatchStudents({ user, batchId, query }) {
  const instituteId = requireInstituteId(user);

  // Validate that the batch belongs to the calling user's institute (BOLA check)
  const batch = await findBatchByInstitute(batchId, instituteId);
  if (!batch) throw new NotFoundError("Batch not found or unauthorized");

  const [total, pageStudents] = await Promise.all([
    countBatchStudents(batchId, query.search),
    listBatchStudentsPage({ batchId, search: query.search, limit: query.limit, offset: query.offset }),
  ]);

  return {
    students: pageStudents,
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.ceil(total / query.limit),
  };
}
