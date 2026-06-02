import { randomBytes } from "crypto";
import { db } from "../../db/index.js";
import { ConflictError, NotFoundError } from "../../lib/errors.js";
import { hashPassword } from "../../lib/password.js";
import { requireInstituteId } from "../../lib/tenant.js";
import { checkPlanLimitForInstitute } from "../payments/payment.service.js";
import {
  countTeachersByInstitute,
  createTeacherProfile,
  findUserByEmail,
  listTeacherBatchMemberships,
  listTeachersByInstitute,
  listTeachersWithBatches,
  findTeacherByInstitute,
  updateTeacherAndUser,
  deleteTeacherProfile,
} from "./teacher.repository.js";
import { serializeTeacherCreateResult } from "./teacher.serializer.js";

export async function createTeacher({ user, payload }) {
  const instituteId = requireInstituteId(user);
  const currentTeacherCount = await countTeachersByInstitute(instituteId);
  await checkPlanLimitForInstitute(instituteId, { teachers: currentTeacherCount });

  if (await findUserByEmail(payload.email)) throw new ConflictError("Email is already registered");

  const generatedPassword = !payload.password;
  const tempPassword = generatedPassword ? randomBytes(12).toString("hex") : payload.password;

  const result = await createTeacherProfile({
    instituteId,
    userData: { name: payload.name, email: payload.email },
    teacherData: { phone: payload.phone },
    passwordHash: await hashPassword(tempPassword),
  });

  return {
    ...serializeTeacherCreateResult(result),
    ...(generatedPassword ? { tempPassword } : {}),
  };
}

export async function listTeachers({ user, query }) {
  const instituteId = user.instituteId;
  if (!instituteId) return { teachers: [], total: 0, page: 1, totalPages: 0 };

  const total = await countTeachersByInstitute(instituteId);
  
  let teachers = [];
  if (total > 0) {
    teachers = await listTeachersWithBatches({ instituteId, limit: query.limit, offset: query.offset });
  }

  return {
    teachers,
    total,
    page: query.page,
    limit: query.limit,
    totalPages: Math.ceil(total / query.limit),
  };
}

export async function updateTeacher({ user, teacherId, payload }) {
  const instituteId = requireInstituteId(user);
  
  const teacher = await findTeacherByInstitute(teacherId, instituteId);
  if (!teacher) throw new NotFoundError("Teacher not found");

  if (payload.email) {
    const existingUser = await findUserByEmail(payload.email);
    if (existingUser && existingUser.id !== teacher.userId) {
      throw new ConflictError("Email is already registered");
    }
  }

  const userUpdates = {};
  if (payload.name !== undefined) userUpdates.name = payload.name;
  if (payload.email !== undefined) userUpdates.email = payload.email;

  const teacherUpdates = {};
  if (payload.phone !== undefined) teacherUpdates.phone = payload.phone;

  await updateTeacherAndUser({
    teacherId,
    userId: teacher.userId,
    userUpdates,
    teacherUpdates,
  });
}

export async function deleteTeacher({ user, teacherId }) {
  const instituteId = requireInstituteId(user);
  
  const teacher = await findTeacherByInstitute(teacherId, instituteId);
  if (!teacher) throw new NotFoundError("Teacher not found");

  await deleteTeacherProfile(teacherId, teacher.userId);
  return { teacherName: teacher.name };
}
