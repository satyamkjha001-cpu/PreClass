import "server-only";

import { extractText, getDocumentProxy } from "unpdf";
import { AppError } from "@/server/errors/app-error";

export const MAX_PDF_PAGES = 300;

function invalidPdf(message: string) {
  return new AppError(message, 400, "INVALID_PDF");
}

/** PDF files carry this marker near the start, whatever their name says. */
function hasPdfMarker(bytes: Uint8Array): boolean {
  return Buffer.from(bytes.subarray(0, 1024)).includes("%PDF-");
}

/** PostgreSQL cannot store NUL characters or broken Unicode. */
function cleanText(text: string): string {
  return text.replaceAll("\0", "").toWellFormed().trim();
}

/**
 * Returns the text of each page, in order. Pages without text, such as
 * scanned images, give an empty string. Throws a 400 error for files that
 * cannot be opened.
 */
export async function extractPdfPages(bytes: Uint8Array): Promise<string[]> {
  if (!hasPdfMarker(bytes)) {
    throw invalidPdf("This file is not a PDF");
  }

  let pdf;

  try {
    // The library takes ownership of the bytes, so give it a copy.
    pdf = await getDocumentProxy(bytes.slice());
  } catch (error) {
    throw invalidPdf(
      error instanceof Error && error.name === "PasswordException"
        ? "Remove the password from this PDF and upload it again"
        : "This PDF is damaged and cannot be opened",
    );
  }

  try {
    if (pdf.numPages > MAX_PDF_PAGES) {
      throw invalidPdf(`The PDF cannot have more than ${MAX_PDF_PAGES} pages`);
    }

    const { text } = await extractText(pdf, { mergePages: false });

    return text.map(cleanText);
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    console.error("[PDF] Text extraction failed", error);
    throw invalidPdf("The text of this PDF could not be read");
  } finally {
    await pdf.cleanup();
  }
}
