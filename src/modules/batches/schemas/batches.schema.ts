import { z } from "zod";
import {
  dateSchema,
  descriptionSchema,
  hasChanges,
  NO_CHANGES_MESSAGE,
  paginationSearchSchema,
} from "@/lib/validations/common.schema";
import { BatchStatus } from "@/generated/prisma/enums";

// Ignores case, spaces and hyphens, so "k7m2-pq9x" works too. The alphabet
// has no 0, 1, I, L, O or U, which are easily misread.
export const joinCodeSchema = z
  .string()
  .transform((value) => value.replace(/[\s-]/g, "").toUpperCase())
  .pipe(
    z.string().regex(
      /^[2-9A-HJKMNP-TV-Z]{8}$/,
      "Enter the 8-character classroom code",
    ),
  );

export const joinClassroomSchema = z.strictObject({ code: joinCodeSchema });

const batchFields = z.strictObject({
  // Examples: 2026B1, 2027B3
  name: z
    .string()
    .trim()
    .min(2, "Enter at least 2 characters")
    .max(50, "Use at most 50 characters"),
  description: descriptionSchema.nullable().optional(),
  startDate: dateSchema.nullable().optional(),
  endDate: dateSchema.nullable().optional(),
});

export const createBatchSchema = batchFields;

export const updateBatchSchema = batchFields
  .partial()
  .extend({ status: z.enum(BatchStatus).optional() })
  .refine(hasChanges, NO_CHANGES_MESSAGE);

export const listBatchesSchema = paginationSearchSchema.extend({
  status: z.enum(BatchStatus).optional(),
});

export type CreateBatchInput = z.infer<typeof createBatchSchema>;
export type UpdateBatchInput = z.infer<typeof updateBatchSchema>;
export type ListBatchesInput = z.infer<typeof listBatchesSchema>;
