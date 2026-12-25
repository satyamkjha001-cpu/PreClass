import assert from "node:assert/strict";
import { test } from "node:test";
import { extractPdfPages, MAX_PDF_PAGES } from "@/modules/documents/pdf-text";
import { makePdf } from "../helpers/pdf";

test("text is returned page by page, and the input stays usable", async () => {
  const bytes = makePdf(["Binary trees", "", "Recursion"]);

  assert.deepEqual(await extractPdfPages(bytes), [
    "Binary trees",
    "",
    "Recursion",
  ]);
  assert.ok(bytes.byteLength > 0); // Still needed for saving the file.
});

test("files that cannot be used are refused with a reason", async () => {
  const encode = (text: string) => new TextEncoder().encode(text);

  await assert.rejects(extractPdfPages(encode("<html></html>")), /not a PDF/);
  await assert.rejects(extractPdfPages(encode("%PDF-1.7 broken")), /damaged/);
  await assert.rejects(
    extractPdfPages(makePdf(Array(MAX_PDF_PAGES + 1).fill("x"))),
    /more than 300 pages/,
  );
});
