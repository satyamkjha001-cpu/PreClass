import { z } from "zod";
import { titleSchema } from "@/lib/validations/common.schema";

export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024; // 20 MB

// The browser supplies the MIME type and it can be faked, so pdf-text.ts also
// checks the content of the file.
export const uploadDocumentSchema = z.strictObject({
  title: titleSchema,
  file: z
    .file()
    .min(1, "The file is empty")
    .max(MAX_DOCUMENT_BYTES, "The file cannot exceed 20 MB")
    .mime("application/pdf", "Only PDF files are allowed"),
});

export const updateDocumentSchema = z.strictObject({
  isPublished: z.boolean(),
});

export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;
