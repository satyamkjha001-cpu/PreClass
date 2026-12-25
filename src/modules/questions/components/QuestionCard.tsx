"use client";

import { z } from "zod";
import ActionButton from "@/components/shared/ActionButton";
import {
  FormError,
  SubmitButton,
  TextAreaField,
  TextField,
} from "@/components/shared/form";
import { Card } from "@/components/shared/ui";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { answerSchema } from "@/modules/questions/schemas/questions.schema";
import AnswerView from "./AnswerView";

const STATUS_LABELS = {
  UNCHECKED: "Not checked yet, visible to students",
  APPROVED: "Approved, visible to students",
  HIDDEN: "Hidden from students",
};

type QuestionCardProps = {
  question: {
    id: string;
    question: string;
    shortAnswer: string;
    steps: string[];
    example: string | null;
    complexity: string | null;
    status: string;
    askedCount: number;
    pageNumbers: number[];
    document: { id: string; title: string } | null;
  };
};

/** One saved answer, for the teacher to check. */
export default function QuestionCard({ question }: QuestionCardProps) {
  const { id, status, askedCount } = question;
  const path = `/api/questions/${id}`;

  return (
    <Card>
      <details>
        <summary className="cursor-pointer font-medium">
          {question.question}
          <span className="mt-1 block text-sm font-normal text-slate-500">
            {STATUS_LABELS[status as keyof typeof STATUS_LABELS]} ·{" "}
            {askedCount === 0 ? "Added by AI" : `Asked: ${askedCount}`}
          </span>
        </summary>
        <div className="mt-4">
          <AnswerView answer={question} />
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-medium text-slate-700">
              Edit (saving also approves it)
            </summary>
            <div className="mt-3">
              <EditAnswerForm question={question} />
            </div>
          </details>
        </div>
      </details>
      <div className="mt-4 flex flex-wrap gap-2 *:text-left">
        {status !== "APPROVED" && (
          <ActionButton path={path} method="PATCH" body={{ status: "APPROVED" }}>
            Approve
          </ActionButton>
        )}
        {status !== "HIDDEN" && (
          <ActionButton path={path} method="PATCH" body={{ status: "HIDDEN" }}>
            Hide
          </ActionButton>
        )}
        <ActionButton
          path={path}
          method="DELETE"
          confirmMessage="Delete this answer? The AI can answer the question again later."
        >
          Delete
        </ActionButton>
      </div>
    </Card>
  );
}

// The form edits steps as text with one step on each line.
const formSchema = z
  .object({
    question: z.string(),
    shortAnswer: z.string(),
    steps: z.string().transform((text) =>
      text
        .split("\n")
        .map((step) => step.trim())
        .filter(Boolean),
    ),
    example: z.string().transform((text) => text.trim() || null),
    complexity: z.string().transform((text) => text.trim() || null),
  })
  .pipe(answerSchema);

function EditAnswerForm({ question }: QuestionCardProps) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    formSchema,
    {
      question: question.question,
      shortAnswer: question.shortAnswer,
      steps: question.steps.join("\n"),
      example: question.example ?? "",
      complexity: question.complexity ?? "",
    },
    (input) => apiRequest(`/api/questions/${question.id}`, "PATCH", input),
  );
  const { id } = question;

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-4">
      <TextField
        id={`${id}-question`}
        label="Question"
        error={errors.question?.message}
        {...register("question")}
      />
      <TextAreaField
        id={`${id}-answer`}
        label="Short answer"
        rows={4}
        error={errors.shortAnswer?.message}
        {...register("shortAnswer")}
      />
      <TextAreaField
        id={`${id}-steps`}
        label="Steps, one on each line"
        rows={4}
        error={errors.steps?.message}
        {...register("steps")}
      />
      <TextAreaField
        id={`${id}-example`}
        label="Example"
        rows={4}
        error={errors.example?.message}
        {...register("example")}
      />
      <TextField
        id={`${id}-complexity`}
        label="Time and space"
        error={errors.complexity?.message}
        {...register("complexity")}
      />
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Save and approve</SubmitButton>
    </form>
  );
}
