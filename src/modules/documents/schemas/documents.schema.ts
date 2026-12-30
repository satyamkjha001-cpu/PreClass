import { z } from "zod";
import {
  hasChanges,
  NO_CHANGES_MESSAGE,
  titleSchema,
  uuidSchema,
} from "@/lib/validations/common.schema";
import { parseGoogleLink } from "../google-file";
import { summarySchema } from "../summary";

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
  isPublished: z.stringbool().default(false), // Forms only send text.
});

export const importDocumentSchema = z.strictObject({
  title: titleSchema,
  url: z
    .string()
    .trim()
    .max(2000)
    .refine(
      (url) => parseGoogleLink(url) !== null,
      "Paste the link of a Google Doc, or of one PDF in Google Drive",
    ),
  lessonIds: z
    .array(uuidSchema)
    .min(1, "Choose at least one class")
    .max(20, "Choose at most 20 classes")
    .transform((ids) => [...new Set(ids)]),
  isPublished: z.boolean().default(false),
});

export const updateDocumentSchema = z
  .strictObject({ title: titleSchema, isPublished: z.boolean() })
  .partial()
  .refine(hasChanges, NO_CHANGES_MESSAGE);

export const updateSummarySchema = z.union([
  z.strictObject({ status: z.enum(["DRAFT", "APPROVED"]) }),
  z.strictObject({ summary: summarySchema }),
]);

export type ImportDocumentInput = z.infer<typeof importDocumentSchema>;
export type UpdateSummaryInput = z.infer<typeof updateSummarySchema>;
export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;
export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;
