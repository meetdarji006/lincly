import { z } from "zod";

export const createBatchSchema = z.object({
  name: z.string().min(2).max(100),
  standard: z.string().min(1).max(20),
  status: z.enum(["active", "inactive"]).optional(),
  schedule: z.string().optional(),
  feeType: z.enum(["monthly", "yearly"]).optional(),
  baseFee: z.number().min(0).optional(),
});

export const updateBatchSchema = createBatchSchema.partial().extend({
  status: z.enum(["active", "inactive"]).optional(),
});

export const assignUsersToBatchSchema = z.object({
  userIds: z.array(z.string().uuid()),
});

export const assignSubjectToBatchSchema = z.object({
  subjectName: z.string().min(2).max(100),
  teacherId: z.string().uuid(),
});

export const updateSubjectSchema = assignSubjectToBatchSchema.partial();
