"use client";

import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { createCourseSchema } from "@/modules/courses/schemas/courses.schema";

export default function CreateCourseForm({ batchId }: { batchId: string }) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    createCourseSchema,
    { title: "" },
    (input) => apiRequest(`/api/batches/${batchId}/courses`, "POST", input),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <TextField
        id="course-title"
        label="Course title"
        placeholder="Data Structures and Algorithms"
        error={errors.title?.message}
        {...register("title")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Add course</SubmitButton>
    </form>
  );
}
