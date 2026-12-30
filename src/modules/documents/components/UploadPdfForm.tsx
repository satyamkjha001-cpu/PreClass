"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { FormError, SubmitButton, TextField } from "@/components/shared/form";
import { apiRequest, errorMessage } from "@/lib/api-client";
import { suggestPdfTitle } from "@/modules/documents/pdf-title";
import { uploadDocumentSchema } from "@/modules/documents/schemas/documents.schema";

const MAX_FILES = 10;

type Item = { key: string; file: File; title: string; error?: string };

type UploadPdfFormProps = {
  lessonId: string;
  topicTitle: string;
  isClassPublished: boolean;
  /** Titles this class already uses, so new names are different. */
  usedTitles: string[];
};

/** Uploads several PDFs, one after the other, with a suggested name each. */
export default function UploadPdfForm({
  lessonId,
  topicTitle,
  isClassPublished,
  usedTitles,
}: UploadPdfFormProps) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>([]);
  const [isPublished, setIsPublished] = useState(true);
  const [wantsSummary, setWantsSummary] = useState(true);
  const [progress, setProgress] = useState<string>();
  const [error, setError] = useState<string>();
  const [doneMessage, setDoneMessage] = useState<string>();

  const updateItem = (key: string, changes: Partial<Item>) =>
    setItems((current) =>
      current.map((item) =>
        item.key === key ? { ...item, ...changes } : item,
      ),
    );
  const removeItem = (key: string) =>
    setItems((current) => current.filter((item) => item.key !== key));

  function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = ""; // Lets the same file be chosen again.
    setDoneMessage(undefined);

    if (items.length + files.length > MAX_FILES) {
      setError(`Choose at most ${MAX_FILES} PDFs at once`);
      return;
    }

    setError(undefined);

    const titles = [...usedTitles, ...items.map(({ title }) => title)];
    const added = files.map((file) => {
      const title = suggestPdfTitle(file.name, topicTitle, titles);
      titles.push(title);

      return { key: crypto.randomUUID(), file, title };
    });

    setItems([...items, ...added]);
  }

  async function upload(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    setDoneMessage(undefined);

    if (items.length === 0) {
      setError("Choose at least one PDF file");
      return;
    }

    const uploaded: { id: string; title: string; status: string }[] = [];

    for (const [index, { key, file, title }] of items.entries()) {
      setProgress(`Uploading ${index + 1} of ${items.length}: ${title}`);
      updateItem(key, { error: undefined });

      // Checked here first, so a wrong file is not sent at all.
      const checked = uploadDocumentSchema.safeParse({
        title,
        file,
        isPublished: String(isPublished),
      });

      if (!checked.success) {
        updateItem(key, { error: checked.error.issues[0].message });
        continue;
      }

      const form = new FormData();
      form.set("title", checked.data.title);
      form.set("file", file);
      form.set("isPublished", String(isPublished));

      try {
        uploaded.push(
          await apiRequest(`/api/lessons/${lessonId}/documents`, "POST", form),
        );
        removeItem(key);
      } catch (cause) {
        updateItem(key, { error: errorMessage(cause) });
      }
    }

    router.refresh();

    // The PDFs are saved now. A summary that fails can be written later.
    const readable = uploaded.filter(({ status }) => status === "PROCESSED");
    let failedSummaries = 0;

    for (const [index, { id, title }] of (wantsSummary
      ? readable
      : []
    ).entries()) {
      setProgress(
        `Uploaded. Writing summary ${index + 1} of ${readable.length}: ${title}. This can take a few minutes`,
      );

      try {
        await apiRequest(`/api/documents/${id}/summary`, "POST");
      } catch {
        failedSummaries++;
      }

      router.refresh();
    }

    setProgress(undefined);

    if (uploaded.length > 0) {
      setDoneMessage(
        `Uploaded: ${uploaded.length}.` +
          (wantsSummary && readable.length > failedSummaries
            ? " Check each AI summary, then approve it."
            : "") +
          (failedSummaries > 0
            ? ` Summaries not written: ${failedSummaries}. Use “Write AI summary” to try again.`
            : ""),
      );
    }
  }

  const isPending = progress !== undefined;

  return (
    <form method="post" onSubmit={upload} noValidate className="space-y-4">
      <h3 className="font-semibold">Upload PDFs</h3>
      <TextField
        id="pdf-files"
        label={`Choose PDFs (up to ${MAX_FILES}, 20 MB and 300 pages each)`}
        type="file"
        accept="application/pdf"
        multiple
        disabled={isPending}
        onChange={addFiles}
      />
      {items.length > 0 && (
        <>
          <p className="text-sm text-slate-500">
            Check the names. A good name says the topic and the part, such as
            “{topicTitle}: Lecture 1”.
          </p>
          <ul className="space-y-4">
            {items.map(({ key, file, title, error: itemError }) => (
              <li key={key}>
                <TextField
                  id={`pdf-title-${key}`}
                  label={`Name for ${file.name}`}
                  value={title}
                  disabled={isPending}
                  error={itemError}
                  onChange={(event) =>
                    updateItem(key, { title: event.target.value })
                  }
                />
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => removeItem(key)}
                  className="mt-1 text-sm text-slate-500 underline disabled:opacity-60"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={isPublished}
          disabled={isPending}
          onChange={(event) => setIsPublished(event.target.checked)}
        />
        {isClassPublished
          ? "Show the PDFs to students right away"
          : "Show the PDFs to students when I publish this class"}
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={wantsSummary}
          disabled={isPending}
          onChange={(event) => setWantsSummary(event.target.checked)}
        />
        Write an AI summary for me to check
      </label>
      <div role="status" className="text-sm text-slate-600 empty:hidden">
        {progress ?? doneMessage}
      </div>
      <FormError>{error}</FormError>
      <SubmitButton isPending={isPending}>
        {items.length > 1 ? `Upload ${items.length} PDFs` : "Upload"}
      </SubmitButton>
    </form>
  );
}
