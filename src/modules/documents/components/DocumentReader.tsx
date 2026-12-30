"use client";

import { useState, useSyncExternalStore } from "react";
import { Card } from "@/components/shared/ui";
import type { PdfSummary } from "@/modules/documents/summary";
import SummaryView from "./SummaryView";

type DocumentReaderProps = {
  id: string;
  title: string;
  summary: PdfSummary | null;
};

const noSubscription = () => () => {};

/** Many phones cannot show a PDF inside a page. */
const useCanShowPdf = () =>
  useSyncExternalStore(
    noSubscription,
    () => navigator.pdfViewerEnabled ?? true,
    () => true,
  );

/** The summary and the PDF, with a button to switch between them. */
export default function DocumentReader({
  id,
  title,
  summary,
}: DocumentReaderProps) {
  const [view, setView] = useState<"summary" | "pdf">(
    summary ? "summary" : "pdf",
  );
  const [page, setPage] = useState(1);
  const canShowPdf = useCanShowPdf();
  const url = `/api/documents/${id}/file`;
  const tabClass = (isActive: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-medium ${
      isActive
        ? "bg-indigo-600 text-white"
        : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
    }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {summary && (
          <>
            <button
              type="button"
              aria-pressed={view === "summary"}
              onClick={() => setView("summary")}
              className={tabClass(view === "summary")}
            >
              Summary
            </button>
            <button
              type="button"
              aria-pressed={view === "pdf"}
              onClick={() => setView("pdf")}
              className={tabClass(view === "pdf")}
            >
              PDF
            </button>
          </>
        )}
        <a
          href={url}
          target="_blank"
          rel="noopener"
          className="ml-auto text-sm font-medium text-indigo-600"
        >
          Open PDF in a new tab
        </a>
      </div>
      {view === "summary" && summary && (
        <Card>
          <p className="mb-4 text-sm text-emerald-700">
            Summary checked by your teacher
          </p>
          <SummaryView
            summary={summary}
            onOpenPage={(target) => {
              setPage(target);
              setView("pdf");
            }}
          />
        </Card>
      )}
      {view === "pdf" &&
        (canShowPdf ? (
          <iframe
            key={page}
            src={`${url}#page=${page}`}
            title={title}
            className="h-[80vh] w-full rounded-xl border border-slate-200 bg-white"
          />
        ) : (
          <Card>
            <p className="text-sm text-slate-600">
              This device cannot show a PDF here. Use “Open PDF in a new tab”
              {page > 1 && ` and go to page ${page}`}.
            </p>
          </Card>
        ))}
    </div>
  );
}
