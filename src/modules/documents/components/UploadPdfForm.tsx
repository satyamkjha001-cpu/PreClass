"use client";

import { z } from "zod";
import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { uploadDocumentSchema } from "@/modules/documents/schemas/documents.schema";

// A file input holds a list; the API expects a single file.
const formSchema = z.object({
  title: uploadDocumentSchema.shape.title,
  file: z
    .custom<FileList | undefined>()
    .refine((files) => files?.length === 1, "Choose a PDF file")
    .transform((files) => files?.[0])
    .pipe(uploadDocumentSchema.shape.file),
});

export default function UploadPdfForm({ lessonId }: { lessonId: string }) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    formSchema,
    { title: "" },
    ({ title, file }) => {
      const form = new FormData();
      form.set("title", title);
      form.set("file", file);

      return apiRequest(`/api/lessons/${lessonId}/documents`, "POST", form);
    },
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <TextField
        id="pdf-title"
        label="PDF title"
        placeholder="Lecture notes"
        error={errors.title?.message}
        {...register("title")}
      />
      <TextField
        id="pdf-file"
        label="PDF file (up to 20 MB, 300 pages)"
        type="file"
        accept="application/pdf"
        error={errors.file?.message}
        {...register("file")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Upload PDF</SubmitButton>
    </form>
  );
}
