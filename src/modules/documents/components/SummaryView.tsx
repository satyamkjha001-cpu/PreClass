import type { PdfSummary } from "@/modules/documents/summary";

type SummaryViewProps = {
  summary: PdfSummary;
  /** Makes page numbers clickable. */
  onOpenPage?: (page: number) => void;
};

export default function SummaryView({ summary, onOpenPage }: SummaryViewProps) {
  const { overview, keyPoints, terms } = summary;

  return (
    <div className="space-y-6 text-sm leading-6 text-slate-700">
      <p className="text-base leading-7 whitespace-pre-wrap">{overview}</p>
      {keyPoints.length > 0 && (
        <section>
          <h3 className="mb-2 font-semibold text-slate-900">Key points</h3>
          <ol className="list-decimal space-y-2 pl-5">
            {keyPoints.map(({ text, page }, index) => (
              <li key={index}>
                {text}{" "}
                {page &&
                  (onOpenPage ? (
                    <button
                      type="button"
                      onClick={() => onOpenPage(page)}
                      className="font-medium whitespace-nowrap text-indigo-600"
                    >
                      See page {page}
                    </button>
                  ) : (
                    <span className="whitespace-nowrap text-slate-500">
                      (page {page})
                    </span>
                  ))}
              </li>
            ))}
          </ol>
        </section>
      )}
      {terms.length > 0 && (
        <section>
          <h3 className="mb-2 font-semibold text-slate-900">Important words</h3>
          <dl className="grid gap-3 sm:grid-cols-2">
            {terms.map(({ term, meaning }, index) => (
              <div key={index} className="rounded-lg bg-slate-50 p-3">
                <dt className="font-medium text-slate-900">{term}</dt>
                <dd>{meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
