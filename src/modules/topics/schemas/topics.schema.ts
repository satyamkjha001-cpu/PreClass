import { z } from "zod";
import {
  descriptionSchema,
  hasChanges,
  minutesSchema,
  NO_CHANGES_MESSAGE,
  orderSchema,
  titleSchema,
  uuidSchema,
} from "@/lib/validations/common.schema";
import { PrerequisiteStatus } from "@/generated/prisma/enums";

export const createTopicSchema = z.strictObject({
  title: titleSchema,
  description: descriptionSchema.nullable().optional(),
  order: orderSchema.optional(),
  estimatedMinutes: minutesSchema.nullable().optional(),
});

export const updateTopicSchema = createTopicSchema
  .partial()
  .refine(hasChanges, NO_CHANGES_MESSAGE);

// Route parameters of /api/topics/[id]/prerequisites/[prerequisiteId]
export const prerequisiteParamsSchema = z.object({
  id: uuidSchema,
  prerequisiteId: uuidSchema,
});

// Creates the link or replaces it. FOUND means the teacher has confirmed it;
// WEAK_MATCH and MISSING block publication until they are resolved.
export const setPrerequisiteSchema = z.strictObject({
  status: z.enum(PrerequisiteStatus).default("FOUND"),
  explanation: descriptionSchema.nullable().default(null),
});

export type CreateTopicInput = z.infer<typeof createTopicSchema>;
export type UpdateTopicInput = z.infer<typeof updateTopicSchema>;
export type SetPrerequisiteInput = z.infer<typeof setPrerequisiteSchema>;
