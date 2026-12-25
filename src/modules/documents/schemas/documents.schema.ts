import { z } from "zod";
import { titleSchema } from "@/lib/validations/common.schema";

// Validation only: upload, storage and processing are not implemented yet.

export const MAX_DOCUMENT_BYTES = 20 * 1024 * 1024; // 20 MB

// The MIME type is supplied by the browser and can be faked. The upload
// service must also check that the file content starts with "%PDF-".
export const uploadDocumentSchema = z.strictObject({
  title: titleSchema,
  file: z
    .file()
    .min(1, "The file is empty")
    .max(MAX_DOCUMENT_BYTES, "The file cannot exceed 20 MB")
    .mime("application/pdf", "Only PDF files are allowed"),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;
