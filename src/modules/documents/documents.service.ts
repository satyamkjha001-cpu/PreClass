import "server-only";

import {
  assertCanManageLesson,
  getLesson,
} from "@/modules/lessons/lessons.service";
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
import { extractPdfPages } from "./pdf-text";
import type {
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
  createdAt: true,
} as const;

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

  return prisma.document.findMany({
    where: { AND: [{ lessonId }, viewableDocument(viewer)] },
    select: publicDocumentSelect,
    orderBy: { createdAt: "asc" },
  });
}

/**
 * Stores a PDF and its text. Files that cannot be opened are refused. A PDF
 * without text (a scan) is kept, because people can still read it, but it is
 * marked FAILED because the AI has nothing to work with.
 */
export async function uploadDocument(
  user: AuthUser,
  lessonId: string,
  { title, file }: UploadDocumentInput,
) {
  await assertCanManageLesson(user, lessonId);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const pages = await extractPdfPages(bytes);
  const hasText = pages.some((text) => text.length > 0);
  const storageKey = await fileStorage.save(bytes, "pdf");

  try {
    return await prisma.document.create({
      data: {
        title,
        fileName: file.name.slice(0, 255),
        storageKey,
        mimeType: "application/pdf",
        fileSizeBytes: bytes.byteLength,
        pageCount: pages.length,
        status: hasText ? "PROCESSED" : "FAILED",
        failureReason: hasText
          ? null
          : "No readable text found. This may be a scanned PDF",
        processedAt: new Date(),
        lessonId,
        uploadedById: user.id,
        pages: {
          create: pages.map((text, index) => ({ pageNumber: index + 1, text })),
        },
      },
      select: publicDocumentSelect,
    });
  } catch (error) {
    await fileStorage.delete(storageKey); // Do not leave an unused file.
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
