import "server-only";

import {
  assertCanManageLesson,
  assertCanManageLessons,
  getLesson,
} from "@/modules/lessons/lessons.service";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { NotFoundError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import {
  manageableBatch,
  viewableDocument,
  type Viewer,
} from "@/server/middleware/authorization";
import { fileStorage } from "@/server/storage/file-storage";
import { deleteWithFiles } from "./document-files";
import { downloadGooglePdf } from "./google-link";
import { extractPdfPages } from "./pdf-text";
import { summarySchema } from "./summary";
import type {
  ImportDocumentInput,
  UpdateDocumentInput,
  UploadDocumentInput,
} from "./schemas/documents.schema";

// Everything except storageKey, which stays on the server.
const publicDocumentSelect = {
  id: true,
  title: true,
  fileName: true,
  fileSizeBytes: true,
  pageCount: true,
  status: true,
  failureReason: true,
  isPublished: true,
  suggestionsRequestedAt: true,
  summary: true,
  summaryStatus: true,
  createdAt: true,
} as const;

type DocumentRow = Prisma.DocumentGetPayload<{
  select: typeof publicDocumentSelect;
}>;

/** Students never receive a summary that the teacher has not approved. */
function withVisibleSummary<Row extends DocumentRow>(viewer: Viewer, row: Row) {
  const isVisible =
    viewer.role !== "STUDENT" || row.summaryStatus === "APPROVED";

  return {
    ...row,
    summary: isVisible
      ? (summarySchema.safeParse(row.summary).data ?? null)
      : null,
    summaryStatus: isVisible ? row.summaryStatus : null,
  };
}

/** Throws a 404 error unless the user may manage this document. */
async function assertCanManageDocument(user: AuthUser, id: string) {
  const allowed = await prisma.document.exists({
    id,
    lesson: { topic: { course: { batch: manageableBatch(user) } } },
  });

  if (!allowed) {
    throw new NotFoundError("Document");
  }
}

export async function listDocuments(viewer: Viewer, lessonId: string) {
  await getLesson(viewer, lessonId); // 404 when the class is not visible

  const documents = await prisma.document.findMany({
    where: { AND: [{ lessonId }, viewableDocument(viewer)] },
    select: publicDocumentSelect,
    orderBy: { createdAt: "asc" },
  });

  return documents.map((document) => withVisibleSummary(viewer, document));
}

/** One PDF with its class, for the page where students read it. */
export async function getDocument(viewer: Viewer, id: string) {
  const document = await prisma.document.findFirst({
    where: { AND: [{ id }, viewableDocument(viewer)] },
    select: {
      ...publicDocumentSelect,
      lesson: {
        select: { id: true, title: true, topic: { select: { title: true } } },
      },
    },
  });

  if (!document) {
    throw new NotFoundError("Document");
  }

  return withVisibleSummary(viewer, document);
}

export async function uploadDocument(
  user: AuthUser,
  lessonId: string,
  { title, file, isPublished }: UploadDocumentInput,
) {
  await assertCanManageLesson(user, lessonId);

  const [document] = await storePdf(user, [lessonId], {
    title,
    fileName: file.name,
    bytes: new Uint8Array(await file.arrayBuffer()),
    isPublished,
  });

  return document;
}

/**
 * Copies a PDF from Google into one or more classes. Later changes to the
 * Google file do not change the copies.
 */
export async function importDocument(
  user: AuthUser,
  { url, title, lessonIds, isPublished }: ImportDocumentInput,
) {
  // Checked before the download, so only a teacher's own classes start one.
  await assertCanManageLessons(user, lessonIds);

  return storePdf(user, lessonIds, {
    title,
    fileName: `${title}.pdf`,
    bytes: await downloadGooglePdf(url),
    isPublished,
  });
}

type PdfInput = {
  title: string;
  fileName: string;
  bytes: Uint8Array<ArrayBuffer>;
  isPublished: boolean;
};

/**
 * Stores a PDF and its text in each class. Files that cannot be opened are
 * refused. A PDF without text (a scan) is kept, because people can still read
 * it, but it is marked FAILED because the AI has nothing to work with.
 */
async function storePdf(
  user: AuthUser,
  lessonIds: string[],
  { title, fileName, bytes, isPublished }: PdfInput,
) {
  const texts = await extractPdfPages(bytes);
  const hasText = texts.some((text) => text.length > 0);
  const pages = texts.map((text, index) => ({ pageNumber: index + 1, text }));
  const storageKeys: string[] = [];

  try {
    // Every class gets its own file, so deleting one never affects another.
    for (let copy = 0; copy < lessonIds.length; copy++) {
      storageKeys.push(await fileStorage.save(bytes, "pdf"));
    }

    return await prisma.$transaction(
      lessonIds.map((lessonId, index) =>
        prisma.document.create({
          data: {
            title,
            fileName: fileName.slice(0, 255),
            storageKey: storageKeys[index],
            mimeType: "application/pdf",
            fileSizeBytes: bytes.byteLength,
            pageCount: pages.length,
            status: hasText ? "PROCESSED" : "FAILED",
            failureReason: hasText
              ? null
              : "No readable text found. This may be a scanned PDF",
            processedAt: new Date(),
            isPublished,
            lessonId,
            uploadedById: user.id,
            pages: { create: pages },
          },
          select: publicDocumentSelect,
        }),
      ),
    );
  } catch (error) {
    // Do not leave unused files.
    await Promise.allSettled(storageKeys.map((key) => fileStorage.delete(key)));
    throw error;
  }
}

/**
 * Returns the PDF if any of the viewers may open it. One browser can be both
 * a signed-in teacher and a student who entered a classroom.
 */
export async function openDocument(viewers: Viewer[], id: string) {
  const document = await prisma.document.findFirst({
    where: { id, OR: viewers.map(viewableDocument) },
    select: { fileName: true, storageKey: true },
  });

  if (!document) {
    throw new NotFoundError("Document");
  }

  return {
    fileName: document.fileName,
    bytes: await fileStorage.read(document.storageKey),
  };
}

export async function updateDocument(
  user: AuthUser,
  id: string,
  input: UpdateDocumentInput,
) {
  await assertCanManageDocument(user, id);

  return prisma.document.update({
    where: { id },
    data: input,
    select: publicDocumentSelect,
  });
}

export async function deleteDocument(user: AuthUser, id: string) {
  await assertCanManageDocument(user, id);
  await deleteWithFiles({ id }, () =>
    prisma.document.delete({ where: { id } }),
  );
}
