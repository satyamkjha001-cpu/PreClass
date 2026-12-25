"use client";

import { z } from "zod";
import {
  FormError,
  SelectField,
  SubmitButton,
  TextField,
} from "@/components/shared/form";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import {
  descriptionSchema,
  uuidSchema,
} from "@/lib/validations/common.schema";

const formSchema = z.object({
  prerequisiteId: uuidSchema,
  explanation: descriptionSchema.transform((text) => text || null),
});

type AddPrerequisiteFormProps = {
  topicId: string;
  /** Other topics of the same course. */
  options: { id: string; title: string }[];
};

export default function AddPrerequisiteForm({
  topicId,
  options,
}: AddPrerequisiteFormProps) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    formSchema,
    { prerequisiteId: "", explanation: "" },
    ({ prerequisiteId, explanation }) =>
      apiRequest(
        `/api/topics/${topicId}/prerequisites/${prerequisiteId}`,
        "PUT",
        { explanation },
      ),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <SelectField
        id="prerequisite-topic"
        label="Topic to revise first"
        error={errors.prerequisiteId && "Choose a topic"}
        {...register("prerequisiteId")}
      >
        <option value="">Choose a topic</option>
        {options.map(({ id, title }) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </SelectField>
      <TextField
        id="prerequisite-reason"
        label="Why it is needed (optional)"
        error={errors.explanation?.message}
        {...register("explanation")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Add prerequisite</SubmitButton>
    </form>
  );
}
