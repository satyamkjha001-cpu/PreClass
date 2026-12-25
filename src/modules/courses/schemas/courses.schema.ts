import { z } from "zod";
import {
  descriptionSchema,
  hasChanges,
  NO_CHANGES_MESSAGE,
  orderSchema,
  titleSchema,
} from "@/lib/validations/common.schema";

export const createCourseSchema = z.strictObject({
  title: titleSchema,
  description: descriptionSchema.nullable().optional(),
  order: orderSchema.optional(),
  isPublished: z.boolean().optional(),
});

export const updateCourseSchema = createCourseSchema
  .partial()
  .refine(hasChanges, NO_CHANGES_MESSAGE);

export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
