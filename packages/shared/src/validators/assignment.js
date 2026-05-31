import { z } from "zod";

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date (use YYYY-MM-DD)");

export const createBatchAssignmentSchema = z.object({
  batchSubjectId: z.string().uuid(),
  dueDate: dateString,
  title: z.string().min(1).max(255),
  description: z.string().max(2000).optional().nullable(),
});

export const setAssignmentCompletionSchema = z.object({
  studentId: z.string().uuid(),
  isDone: z.boolean(),
});

/** Bulk save done / not done for every student in the batch (same pattern as test marks). */
export const saveAssignmentCompletionsSchema = z.object({
  records: z.array(
    z.object({
      studentId: z.string().uuid(),
      isDone: z.boolean(),
    })
  ),
});
