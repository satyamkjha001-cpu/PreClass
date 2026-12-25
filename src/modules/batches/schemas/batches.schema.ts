import { z } from "zod";
import {
  dateSchema,
  descriptionSchema,
  hasChanges,
  NO_CHANGES_MESSAGE,
  paginationSearchSchema,
} from "@/lib/validations/common.schema";
import { BatchStatus } from "@/generated/prisma/enums";

const batchFields = z.strictObject({
  // Examples: 2026B1, 2027B3
  name: z.string().trim().min(2).max(50),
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
