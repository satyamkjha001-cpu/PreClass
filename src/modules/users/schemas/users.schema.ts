import { z } from "zod";
import { hasChanges, NO_CHANGES_MESSAGE } from "@/lib/validations/common.schema";
import { nameSchema } from "@/modules/auth/schemas/auth.schema";

// Email and role are not editable here: both affect account security.
export const updateProfileSchema = z
  .strictObject({ name: nameSchema.optional() })
  .refine(hasChanges, NO_CHANGES_MESSAGE);

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
