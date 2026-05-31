import { randomBytes } from "crypto";
import { ConflictError } from "../../lib/errors.js";
import { hashPassword } from "../../lib/password.js";
import { requireInstituteId } from "../../lib/tenant.js";
import { checkPlanLimitForInstitute } from "../payments/payment.service.js";
import {
  createTeacherProfile,
  findUserByEmail,
  countTeachersByInstitute,
  listTeachersWithBatches,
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
