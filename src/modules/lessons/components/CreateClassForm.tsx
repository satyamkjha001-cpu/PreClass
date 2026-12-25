"use client";

import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { createLessonSchema } from "@/modules/lessons/schemas/lessons.schema";

export default function CreateClassForm({ topicId }: { topicId: string }) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    createLessonSchema,
    { title: "" },
    (input) => apiRequest(`/api/topics/${topicId}/lessons`, "POST", input),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-3">
      <TextField
        id={`class-title-${topicId}`} // One form per topic on the page.
        label="New class"
        placeholder="Class 1: Introduction"
        error={errors.title?.message}
        {...register("title")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Add class</SubmitButton>
    </form>
  );
}
