"use client";

import { z } from "zod";
import ActionButton from "@/components/shared/ActionButton";
import {
  FormError,
  SelectField,
  SubmitButton,
} from "@/components/shared/form";
import { Card, PdfLink } from "@/components/shared/ui";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest } from "@/lib/api-client";
import { uuidSchema } from "@/lib/validations/common.schema";

const NEW_TOPIC = "new";

const formSchema = z.object({
  topicId: z
    .union([z.literal(NEW_TOPIC), uuidSchema], { error: "Choose a topic" })
    .transform((value) => (value === NEW_TOPIC ? null : value)),
});

type SuggestionCardProps = {
  suggestion: {
    id: string;
    title: string;
    explanation: string;
    pageNumbers: number[];
    match: "FOUND" | "WEAK_MATCH" | "MISSING";
    document: { id: string; title: string };
    matchedTopic: { id: string; title: string } | null;
  };
  /** Course topics that are not linked yet. */
  options: { id: string; title: string }[];
};

export default function SuggestionCard({
  suggestion,
  options,
}: SuggestionCardProps) {
  const { id, title, match, matchedTopic, document, pageNumbers } = suggestion;
  const path = `/api/suggestions/${id}`;
  const isFound = match === "FOUND" && matchedTopic !== null;

  return (
    <Card>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-sm text-slate-600">{suggestion.explanation}</p>
          <p className="mt-1 text-sm text-slate-500">
            <PdfLink id={document.id} title={document.title} />, page{" "}
            {pageNumbers.join(", ")}
          </p>
          <p
            className={`mt-1 text-sm ${isFound ? "text-emerald-700" : "text-amber-700"}`}
          >
            {isFound
              ? `In your course: ${matchedTopic.title}`
              : matchedTopic
                ? `Weak match: ${matchedTopic.title} may not cover this`
                : "Missing: no topic in your course covers this"}
          </p>
        </div>
        <div className="flex gap-2">
          {isFound && (
            <ActionButton
              path={path}
              method="PATCH"
              body={{ status: "ACCEPTED", topicId: matchedTopic.id }}
            >
              Accept
            </ActionButton>
          )}
          <ActionButton
            path={path}
            method="PATCH"
            body={{ status: "REJECTED" }}
          >
            Reject
          </ActionButton>
        </div>
      </div>
      {!isFound && (
        <ChooseTopicForm
          id={id}
          title={title}
          matchedTopicId={matchedTopic?.id}
          options={options}
        />
      )}
    </Card>
  );
}

type ChooseTopicFormProps = {
  id: string;
  title: string;
  matchedTopicId?: string;
  options: SuggestionCardProps["options"];
};

function ChooseTopicForm({
  id,
  title,
  matchedTopicId = "",
  options,
}: ChooseTopicFormProps) {
  const { register, errors, isPending, onSubmit } = useApiForm(
    formSchema,
    { topicId: matchedTopicId },
    ({ topicId }) =>
      apiRequest(`/api/suggestions/${id}`, "PATCH", {
        status: "ACCEPTED",
        topicId,
      }),
  );

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="mt-4 space-y-3">
      <SelectField
        id={`suggestion-topic-${id}`}
        label="Topic to revise first"
        error={errors.topicId?.message}
        {...register("topicId")}
      >
        <option value="">Choose a topic</option>
        <option value={NEW_TOPIC}>Create new topic: {title}</option>
        {options.map((topic) => (
          <option key={topic.id} value={topic.id}>
            {topic.title}
          </option>
        ))}
      </SelectField>
      <FormError>{errors.root?.message}</FormError>
      <SubmitButton isPending={isPending}>Accept</SubmitButton>
    </form>
  );
}
