import { z } from "zod";

export const createTeacherSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(10).max(15),
  password: z.string().min(6).optional(), // optional if we auto-generate it or send invite link
});

export const updateTeacherSchema = createTeacherSchema.partial().extend({
  isActive: z.boolean().optional(),
});
