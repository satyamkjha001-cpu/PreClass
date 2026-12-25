import { z } from "zod";
import { uuidSchema } from "@/lib/validations/common.schema";

export const decideSuggestionSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("REJECTED") }),
  z.strictObject({
    status: z.literal("ACCEPTED"),
    // The topic to link. null creates a new topic with the suggested title.
    topicId: uuidSchema.nullable(),
  }),
]);

export type DecideSuggestionInput = z.infer<typeof decideSuggestionSchema>;
