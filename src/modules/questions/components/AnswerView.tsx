import { PdfLink } from "@/components/shared/ui";

type AnswerViewProps = {
  answer: {
    shortAnswer: string;
    steps: string[];
    example: string | null;
    complexity: string | null;
    pageNumbers: number[];
    document: { id: string; title: string } | null;
  };
};

/** Shows every answer in the same order, so it is quick to read. */
export default function AnswerView({ answer }: AnswerViewProps) {
  const { shortAnswer, steps, example, complexity, document } = answer;

  return (
    <div className="space-y-3 text-sm leading-6 text-slate-700">
      <p className="whitespace-pre-wrap">{shortAnswer}</p>
      {steps.length > 0 && (
        <div>
          <p className="font-medium text-slate-900">Steps</p>
          <ol className="list-decimal pl-5">
            {steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        </div>
      )}
      {example && (
        <div>
          <p className="font-medium text-slate-900">Example</p>
          <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-50 p-3">
            {example}
          </pre>
        </div>
      )}
      {complexity && (
        <p>
          <span className="font-medium text-slate-900">Time and space:</span>{" "}
          {complexity}
        </p>
      )}
      {document && answer.pageNumbers.length > 0 && (
        <p className="text-slate-500">
          From <PdfLink id={document.id} title={document.title} />, page{" "}
          {answer.pageNumbers.join(", ")}
        </p>
      )}
    </div>
  );
}
