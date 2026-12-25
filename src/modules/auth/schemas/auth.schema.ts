import { z } from "zod";
import { emailSchema } from "@/lib/validations/common.schema";

// -----------------------------------------
// 1. Password validation
// -----------------------------------------

export const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .max(128, "Password cannot exceed 128 characters");

// -----------------------------------------
// 2. Registration validation
// -----------------------------------------

export const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must contain at least 2 characters")
  .max(80, "Name cannot exceed 80 characters");

// strictObject rejects unknown keys, so nobody can send their own "role".
export const registerSchema = z.strictObject({
  name: nameSchema,

  email: emailSchema,

  password: passwordSchema,

  // Must match TEACHER_INVITE_CODE to create a teacher account.
  // Without it, a student account is created.
  teacherInviteCode: z.string().trim().min(1).max(200).optional(),
});

// -----------------------------------------
// 3. Login validation
// -----------------------------------------

export const loginSchema = z.strictObject({
  email: emailSchema,

  password: z
    .string()
    .min(1, "Password is required")
    .max(128, "Invalid password"),
});

// -----------------------------------------
// 4. TypeScript types
// -----------------------------------------

export type RegisterInput = z.infer<typeof registerSchema>;

export type LoginInput = z.infer<typeof loginSchema>;
export type PasswordInput = z.infer<typeof passwordSchema>;
