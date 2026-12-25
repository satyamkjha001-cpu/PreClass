import "server-only";

import { AppError } from "@/server/errors/app-error";
import { HTTP_STATUS } from "@/server/http/http-status";
import { parseGoogleLink } from "./google-file";
import { MAX_DOCUMENT_BYTES } from "./schemas/documents.schema";

const TIME_LIMIT_MS = 60 * 1000;
const MAX_REDIRECTS = 5;

const linkError = (message: string) =>
  new AppError(message, HTTP_STATUS.BAD_REQUEST, "GOOGLE_LINK_FAILED");

const notSharedError = () =>
  linkError(
    "Google did not let us open this file. In Google, choose Share, then “Anyone with the link”, and check that it is a Google Doc or a PDF",
  );

/** Google sends downloads from these addresses. */
function isDownloadHost({ protocol, hostname }: URL) {
  return (
    protocol === "https:" &&
    (["docs.google.com", "drive.google.com", "drive.usercontent.google.com"].includes(
      hostname,
    ) ||
      hostname.endsWith(".googleusercontent.com"))
  );
}

/**
 * Downloads a shared Google Doc, or a PDF in Google Drive, as a PDF. It works
 * without a Google account, so only files shared by link can be opened.
 */
export async function downloadGooglePdf(link: string) {
  const file = parseGoogleLink(link);

  if (!file) {
    throw linkError("This is not a Google Docs or Google Drive link");
  }

  const start =
    file.type === "doc"
      ? `https://docs.google.com/document/d/${file.id}/export?format=pdf`
      : `https://drive.google.com/uc?export=download&id=${file.id}`;

  try {
    return await download(new URL(start), AbortSignal.timeout(TIME_LIMIT_MS));
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    console.error(
      "[GOOGLE] Download failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    throw linkError("The file could not be downloaded. Please try again");
  }
}

async function download(url: URL, signal: AbortSignal) {
  for (let step = 0; step <= MAX_REDIRECTS; step++) {
    // Each redirect is checked, so it cannot lead to a private address.
    const response = await fetch(url, { redirect: "manual", signal });
    const next = response.headers.get("location");

    if (response.status >= 300 && response.status < 400 && next) {
      await response.body?.cancel();
      url = new URL(next, url);

      if (!isDownloadHost(url)) {
        throw notSharedError(); // Usually Google's login page.
      }

      continue;
    }

    // Google shows a web page when a file is private or too large to scan.
    if (
      !response.ok ||
      response.headers.get("content-type")?.startsWith("text/html")
    ) {
      await response.body?.cancel();
      throw notSharedError();
    }

    return readLimited(response);
  }

  throw notSharedError();
}

/** Stops as soon as the file is too large, whatever size Google announced. */
async function readLimited(response: Response) {
  const chunks: Uint8Array<ArrayBuffer>[] = [];
  const reader = response.body?.getReader();
  let size = 0;

  while (reader) {
    const { done, value } = await reader.read();

    if (done) {
      break;
    }

    size += value.byteLength;

    if (size > MAX_DOCUMENT_BYTES) {
      await reader.cancel();
      throw linkError("The file cannot exceed 20 MB");
    }

    chunks.push(value);
  }

  return new Uint8Array(await new Blob(chunks).arrayBuffer());
}
