"use client";

import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { optionalNumber, useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { createTopicSchema } from "@/modules/topics/schemas/topics.schema";

export default function CreateTopicForm({ courseId }: { courseId: string }) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    createTopicSchema,
    { title: "" },
    (input) => apiRequest(`/api/courses/${courseId}/topics`, "POST", input),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <TextField
        id="topic-title"
        label="Topic title"
        placeholder="Binary Trees"
        error={errors.title?.message}
        {...register("title")}
      />
      <TextField
        id="topic-minutes"
        label="Revision time in minutes (optional)"
        type="number"
        min={1}
        error={errors.estimatedMinutes?.message}
        {...register("estimatedMinutes", optionalNumber)}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Add topic</SubmitButton>
    </form>
  );
}
