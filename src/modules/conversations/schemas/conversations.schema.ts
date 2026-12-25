import { z } from "zod";
import { titleSchema, uuidSchema } from "@/lib/validations/common.schema";

// Validation only: the AI chat is not implemented yet.

export const createConversationSchema = z.strictObject({
  lessonId: uuidSchema,
  title: titleSchema.optional(),
});

// The role is never accepted from the client: the server decides it.
export const sendMessageSchema = z.strictObject({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(4000, "Message cannot exceed 4000 characters"),
});

export type CreateConversationInput = z.infer<typeof createConversationSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
