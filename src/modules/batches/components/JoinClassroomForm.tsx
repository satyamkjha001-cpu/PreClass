"use client";

import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { joinClassroomSchema } from "@/modules/batches/schemas/batches.schema";

export default function JoinClassroomForm() {
  const { register, errors, isPending, onSubmit } = useApiForm(
    joinClassroomSchema,
    { code: "" },
    (input) => apiRequest("/api/student/classrooms", "POST", input),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <TextField
        id="classroom-code"
        label="Classroom code"
        placeholder="K7M2-PQ9X"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        error={errors.code?.message}
        {...register("code")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Enter classroom</SubmitButton>
    </form>
  );
}
