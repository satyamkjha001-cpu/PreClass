import { z } from "zod";
import {
  hasChanges,
  NO_CHANGES_MESSAGE,
  titleSchema,
} from "@/lib/validations/common.schema";
import { RevisionStatus } from "@/generated/prisma/enums";

export const createRevisionSchema = z.strictObject({
  title: titleSchema,
  content: z.string().trim().min(1).max(100_000),
});

export const updateRevisionSchema = createRevisionSchema
  .partial()
  .refine(hasChanges, NO_CHANGES_MESSAGE);

// Allowed moves between statuses are defined in revisions.workflow.ts.
export const changeRevisionStatusSchema = z.strictObject({
  status: z.enum(RevisionStatus),
});

export type CreateRevisionInput = z.infer<typeof createRevisionSchema>;
export type UpdateRevisionInput = z.infer<typeof updateRevisionSchema>;
export type ChangeRevisionStatusInput = z.infer<
  typeof changeRevisionStatusSchema
>;
