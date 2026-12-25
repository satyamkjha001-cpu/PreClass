"use client";

import { useState } from "react";
import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { importDocumentSchema } from "@/modules/documents/schemas/documents.schema";

type ClassOption = {
  id: string;
  title: string;
  topicTitle: string;
  courseTitle: string;
  classroomName: string;
};

type ImportPdfFormProps = { lessonId: string; classes: ClassOption[] };

// The chosen classes are kept outside the form fields.
const formSchema = importDocumentSchema.omit({ lessonIds: true });

/** Adds one Google file to this class and to classes in other classrooms. */
export default function ImportPdfForm({
  lessonId,
  classes,
}: ImportPdfFormProps) {
  const [chosenIds, setChosenIds] = useState([lessonId]);
  const { register, errors, isPending, onSubmit } = useApiForm(
    formSchema,
    { title: "", url: "", isPublished: true },
    (input) =>
      apiRequest("/api/documents/import", "POST", {
        ...input,
        lessonIds: chosenIds,
      }),
  );

  const current = classes.find(({ id }) => id === lessonId);
  const sameName = (a: string, b?: string) =>
    a.trim().toLowerCase() === b?.trim().toLowerCase();
  // The same class, taught in other classrooms.
  const sameClassIds = classes
    .filter(
      ({ title, topicTitle }) =>
        sameName(title, current?.title) &&
        sameName(topicTitle, current?.topicTitle),
    )
    .map(({ id }) => id);

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <TextField
        id="google-title"
        label="Title"
        placeholder="Lecture notes"
        error={errors.title?.message}
        {...register("title")}
      />
      <TextField
        id="google-url"
        label="Google Doc or Drive PDF link"
        type="url"
        placeholder="https://docs.google.com/document/d/…"
        error={errors.url?.message}
        {...register("url")}
      />
      <p className="text-sm text-slate-500">
        In Google, first choose Share → Anyone with the link.
      </p>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-slate-700">
          Add to classes ({chosenIds.length} chosen)
        </legend>
        {sameClassIds.length > 1 && (
          <button
            type="button"
            onClick={() => setChosenIds(sameClassIds)}
            className="mb-2 text-left text-sm font-medium text-indigo-600"
          >
            Choose this class in all classrooms ({sameClassIds.length})
          </button>
        )}
        <div className="max-h-60 space-y-2 overflow-y-auto rounded-lg border border-slate-300 p-3">
          {classes.map(({ id, title, topicTitle, courseTitle, classroomName }) => (
            <label key={id} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={chosenIds.includes(id)}
                onChange={(event) =>
                  setChosenIds((ids) =>
                    event.target.checked
                      ? [...ids, id]
                      : ids.filter((other) => other !== id),
                  )
                }
              />
              <span>
                {classroomName}: {title}
                <span className="block text-slate-500">
                  {courseTitle} · {topicTitle}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...register("isPublished")} />
        Show to students right away
      </label>
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Add from Google</SubmitButton>
    </form>
  );
}
