"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  FormError,
  SubmitButton,
  TextField,
} from "@/components/shared/form";
import { Card, EmptyState } from "@/components/shared/ui";
import { useApiForm } from "@/components/shared/useApiForm";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { keywords, normalizeText } from "@/lib/text-search";
import type {
  AskResult,
  StudentAnswer,
} from "@/modules/questions/questions.service";
import { askQuestionSchema } from "@/modules/questions/schemas/questions.schema";
import AnswerView from "./AnswerView";

type QuestionBankProps = { lessonId: string; answers: StudentAnswer[] };

/** Ask a question, and read what the class asked before. */
export default function QuestionBank({ lessonId, answers }: QuestionBankProps) {
  const [similarTo, setSimilarTo] = useState("");
  const [result, setResult] = useState<AskResult>();
  const [search, setSearch] = useState("");

  const [isRetrying, startRetry] = useTransition();
  const [retryError, setRetryError] = useState<string>();
  const router = useRouter();

  const ask = (question: string, skipSimilar: boolean) =>
    apiRequest<AskResult>(`/api/lessons/${lessonId}/questions`, "POST", {
      question,
      skipSimilar,
    });

  const form = useApiForm(
    askQuestionSchema,
    { question: "" },
    async ({ question }) => {
      setResult(undefined);
      setRetryError(undefined);
      setResult(await ask(question, false));
      setSimilarTo(question);
    },
  );

  // The student saw similar questions, but none of them fits.
  function askAnyway() {
    setRetryError(undefined);
    startRetry(async () => {
      try {
        setResult(await ask(similarTo, true));
        router.refresh();
      } catch (error) {
        setRetryError(errorMessage(error));
      }
    });
  }

  const words = [...keywords(search)];
  const found = answers.filter((answer) => {
    const text = normalizeText(`${answer.question} ${answer.shortAnswer}`);

    // The first check also matches a word that is still being typed.
    return (
      text.includes(normalizeText(search)) ||
      (words.length > 0 && words.every((word) => text.includes(word)))
    );
  });

  return (
    <div className="space-y-6">
      <Card>
        <form
          method="post"
          onSubmit={form.onSubmit}
          noValidate
          className="space-y-4"
        >
          <TextField
            id="question"
            label="Ask a question about this topic"
            placeholder="Why does recursion need a base case?"
            error={form.errors.question?.message}
            {...form.register("question")}
          />
          <p className="text-sm text-slate-500">
            Your class sees the question and answer, but not who asked. Do not
            write names or private details.
          </p>
          <FormError>{form.errors.root?.message}</FormError>
          <SubmitButton isPending={form.isPending}>Ask</SubmitButton>
        </form>
      </Card>

      <div aria-live="polite" className="space-y-3 empty:hidden">
        {(form.isPending || isRetrying) && (
          <p className="text-sm text-slate-500">
            Finding an answer… a new question can take a minute.
          </p>
        )}
        {result?.type === "answer" && (
          <>
            <Card>
              <h3 className="mb-3 font-semibold">{result.answer.question}</h3>
              <CheckedLabel isChecked={result.answer.isChecked} />
              <AnswerView answer={result.answer} />
            </Card>
            {result.related.length > 0 && (
              <>
                <h3 className="font-semibold">Related questions</h3>
                <AnswerList answers={result.related} />
              </>
            )}
          </>
        )}
        {result?.type === "similar" && (
          <>
            <h3 className="font-semibold">Is it one of these?</h3>
            <AnswerList answers={result.answers} />
            <FormError>{retryError}</FormError>
            <button
              type="button"
              onClick={askAnyway}
              disabled={isRetrying}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              None of these, get a new answer
            </button>
          </>
        )}
      </div>
      {answers.length === 0 ? (
        <EmptyState>No questions yet. Ask the first one.</EmptyState>
      ) : (
        <div className="space-y-3">
          <TextField
            id="search-questions"
            label={`Search all answers (${answers.length})`}
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {found.length === 0 ? (
            <EmptyState>No saved answer matches. Ask it above.</EmptyState>
          ) : (
            <AnswerList answers={found} />
          )}
        </div>
      )}
    </div>
  );
}

function AnswerList({ answers }: { answers: StudentAnswer[] }) {
  return (
    <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
      {answers.map((answer) => (
        <li key={answer.id}>
          <details>
            <summary className="cursor-pointer px-6 py-4 text-sm font-medium">
              {answer.question}
            </summary>
            <div className="px-6 pb-5">
              <CheckedLabel isChecked={answer.isChecked} />
              <AnswerView answer={answer} />
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

function CheckedLabel({ isChecked }: { isChecked: boolean }) {
  return (
    <p
      className={`mb-2 text-sm ${isChecked ? "text-emerald-700" : "text-amber-700"}`}
    >
      {isChecked
        ? "Checked by your teacher"
        : "Written by AI. Not checked yet, so it can be wrong"}
    </p>
  );
}
