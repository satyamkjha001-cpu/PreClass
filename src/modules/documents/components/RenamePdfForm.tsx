"use client";

import { z } from "zod";
import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { titleSchema } from "@/lib/validations/common.schema";

const formSchema = z.object({ title: titleSchema });

export default function RenamePdfForm({
  id,
  title,
}: {
  id: string;
  title: string;
}) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    formSchema,
    { title },
    (input) => apiRequest(`/api/documents/${id}`, "PATCH", input),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-3">
      <TextField
        id={`${id}-title`}
        label="Name"
        error={errors.title?.message}
        {...register("title")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Save name</SubmitButton>
    </form>
  );
}
