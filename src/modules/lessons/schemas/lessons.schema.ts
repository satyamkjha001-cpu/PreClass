import { z } from "zod";
import {
  descriptionSchema,
  hasChanges,
  minutesSchema,
  NO_CHANGES_MESSAGE,
  orderSchema,
  titleSchema,
} from "@/lib/validations/common.schema";

// A lesson is one upcoming class.
export const createLessonSchema = z.strictObject({
  title: titleSchema,
  description: descriptionSchema.nullable().optional(),
  content: z.string().trim().max(100_000).nullable().optional(),
  order: orderSchema.optional(),
  durationMinutes: minutesSchema.nullable().optional(),
  isPublished: z.boolean().optional(),
});

export const updateLessonSchema = createLessonSchema
  .partial()
  .refine(hasChanges, NO_CHANGES_MESSAGE);

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
