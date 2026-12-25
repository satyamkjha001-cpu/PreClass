import { z } from "zod";
import {
  emailSchema,
  paginationSearchSchema,
} from "@/lib/validations/common.schema";
import { EnrollmentStatus } from "@/generated/prisma/enums";

// Teachers add students by the email of an existing student account.
export const createEnrollmentSchema = z.strictObject({ email: emailSchema });

export const updateEnrollmentSchema = z.strictObject({
  status: z.enum(EnrollmentStatus),
});

export const listEnrollmentsSchema = paginationSearchSchema.extend({
  status: z.enum(EnrollmentStatus).optional(),
});

export type CreateEnrollmentInput = z.infer<typeof createEnrollmentSchema>;
export type UpdateEnrollmentInput = z.infer<typeof updateEnrollmentSchema>;
export type ListEnrollmentsInput = z.infer<typeof listEnrollmentsSchema>;
