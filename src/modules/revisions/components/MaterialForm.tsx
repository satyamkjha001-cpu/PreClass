"use client";

import {
  FormError,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/shared/form";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { createRevisionSchema } from "@/modules/revisions/schemas/revisions.schema";

type MaterialFormProps = {
  lessonId: string;
  /** Pass existing material to edit it; leave out to add new material. */
  material?: { id: string; title: string; content: string };
};

export default function MaterialForm({
  lessonId,
  material,
}: MaterialFormProps) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    createRevisionSchema,
    { title: material?.title ?? "", content: material?.content ?? "" },
    (input) =>
      material
        ? apiRequest(`/api/revisions/${material.id}`, "PATCH", input)
        : apiRequest(`/api/lessons/${lessonId}/revisions`, "POST", input),
  );
  const idPrefix = material?.id ?? "new";

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <TextField
        id={`${idPrefix}-title`}
        label="Title"
        placeholder="Recursion recap"
        error={errors.title?.message}
        {...register("title")}
      />
      <TextAreaField
        id={`${idPrefix}-content`}
        label="Explanation and examples"
        error={errors.content?.message}
        {...register("content")}
      />
      <p className="text-sm text-slate-500">
        Start a line with ## for a heading or - for a list. Put ``` on the line
        before and after code.
      </p>
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>
        {material ? "Save changes" : "Add material"}
      </SubmitButton>
    </form>
  );
}
