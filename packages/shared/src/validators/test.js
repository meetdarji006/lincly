import { z } from "zod";

export const createTestSchema = z.object({
  title: z.string().min(3).max(255),
  subjectName: z.string().min(2).max(100),
  date: z.string().datetime().or(z.date()),
  maxMarks: z.number().positive(),
});

export const saveTestMarksSchema = z.object({
  marks: z.array(z.object({
    studentId: z.string().uuid(),
    marksObtained: z.number().min(0).nullable(), // null means absent or not graded
    remarks: z.string().max(500).optional().nullable(),
  })),
});
