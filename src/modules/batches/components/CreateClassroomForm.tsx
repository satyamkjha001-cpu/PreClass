"use client";

import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { emptyToUndefined, useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { createBatchSchema } from "@/modules/batches/schemas/batches.schema";

export default function CreateClassroomForm() {
  const { register, errors, isPending, onSubmit } = useApiForm(
    createBatchSchema,
    { name: "" },
    (input) => apiRequest("/api/batches", "POST", input),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <TextField
        id="classroom-name"
        label="Classroom name"
        placeholder="2026B1"
        error={errors.name?.message}
        {...register("name")}
      />
      <TextField
        id="classroom-description"
        label="Description (optional)"
        error={errors.description?.message}
        {...register("description", emptyToUndefined)}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Create classroom</SubmitButton>
    </form>
  );
}
