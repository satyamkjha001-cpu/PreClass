"use client";

import { z } from "zod";
import ActionButton from "@/components/shared/ActionButton";
import {
  FormError,
  SubmitButton,
  TextAreaField,
} from "@/components/shared/form";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import {
  keyPointsToText,
  summarySchema,
  termsToText,
  textToKeyPoints,
  textToTerms,
  type PdfSummary,
} from "@/modules/documents/summary";
import SummaryView from "./SummaryView";

type SummaryPanelProps = {
  documentId: string;
  summary: PdfSummary;
  isApproved: boolean;
};

/** Where the teacher checks the AI summary of one PDF. */
export default function SummaryPanel({
  documentId,
  summary,
  isApproved,
}: SummaryPanelProps) {
  const path = `/api/documents/${documentId}/summary`;

  return (
    <details className="mt-4 rounded-lg border border-slate-200 p-4">
      <summary className="cursor-pointer text-sm font-medium">
        AI summary:{" "}
        {isApproved ? "approved" : "check it, students cannot see it yet"}
      </summary>
      <div className="mt-4 space-y-4">
        <SummaryView summary={summary} />
        <div className="flex *:text-left">
          <ActionButton
            path={path}
            method="PATCH"
            body={{ status: isApproved ? "DRAFT" : "APPROVED" }}
          >
            {isApproved ? "Hide summary" : "Approve summary"}
          </ActionButton>
        </div>
        <details>
          <summary className="cursor-pointer text-sm font-medium text-slate-700">
            Edit (saving also approves it)
          </summary>
          <div className="mt-3">
            {/* A new key loads the saved text into the form again. */}
            <EditSummaryForm
              key={JSON.stringify(summary)}
              documentId={documentId}
              summary={summary}
            />
          </div>
        </details>
      </div>
    </details>
  );
}

const formSchema = z
  .object({
    overview: z.string(),
    keyPoints: z.string().transform(textToKeyPoints),
    terms: z.string().transform(textToTerms),
  })
  .pipe(summarySchema);

type EditSummaryFormProps = Pick<SummaryPanelProps, "documentId" | "summary">;

function EditSummaryForm({ documentId, summary }: EditSummaryFormProps) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    formSchema,
    {
      overview: summary.overview,
      keyPoints: keyPointsToText(summary.keyPoints),
      terms: termsToText(summary.terms),
    },
    (input) =>
      apiRequest(`/api/documents/${documentId}/summary`, "PATCH", {
        summary: input,
      }),
  );
  // An error can belong to the whole list or to one of its lines.
  const listError = (error?: { message?: string }) =>
    error &&
    (error.message ??
      Object.values(error)
        .flatMap((line) => Object.values(line ?? {}))
        .map((field) => (field as { message?: string } | undefined)?.message)
        .find(Boolean) ??
      "Check this list");

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <TextAreaField
        id={`${documentId}-overview`}
        label="Overview"
        rows={4}
        error={errors.overview?.message}
        {...register("overview")}
      />
      <TextAreaField
        id={`${documentId}-points`}
        label="Key points, one on each line. End with [page 3] to link a page"
        error={listError(errors.keyPoints)}
        {...register("keyPoints")}
      />
      <TextAreaField
        id={`${documentId}-terms`}
        label="Important words, one on each line: word = meaning"
        error={listError(errors.terms)}
        {...register("terms")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Save and approve</SubmitButton>
    </form>
  );
}
