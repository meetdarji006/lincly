import { z } from "zod";

export const createStudentSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(10).max(15),
  parentName: z.string().min(2).max(100),
  parentPhone: z.string().min(10).max(15),
  standard: z.string().min(1).max(20),
  section: z.string().max(10).optional(),
  address: z.string().max(500).optional(),
  dateOfBirth: z.string().optional(),
});

export const updateStudentSchema = createStudentSchema.partial().extend({
  isActive: z.boolean().optional(),
});
