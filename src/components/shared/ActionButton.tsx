"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { apiRequest, errorMessage } from "@/lib/api-client";

type ActionButtonProps = {
  path: string;
  method: "POST" | "PATCH" | "DELETE";
  body?: unknown;
  /** Asks this question first. Use it for actions that take access away. */
  confirmMessage?: string;
  /** Shown instead of the label while a slow call is running. */
  pendingText?: string;
  children: string;
};

/** A button that makes one API call and then refreshes the page's data. */
export default function ActionButton({
  path,
  method,
  body,
  confirmMessage,
  pendingText,
  children,
}: ActionButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  function run() {
    if (confirmMessage && !window.confirm(confirmMessage)) {
      return;
    }

    setError(undefined);
    startTransition(async () => {
      try {
        await apiRequest(path, method, body);
        router.refresh();
      } catch (cause) {
        setError(errorMessage(cause));
      }
    });
  }

  return (
    <div className="shrink-0 text-right">
      <button
        type="button"
        onClick={run}
        disabled={isPending}
        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
      >
        {isPending && pendingText ? pendingText : children}
      </button>
      {error && (
        <p role="alert" className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
