import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db/prisma";
import { fileStorage } from "@/server/storage/file-storage";

/**
 * Deletes database rows together with the PDF files that belong to them.
 *
 * The database removes documents by itself when their class, topic or course
 * is deleted, but it cannot remove files. The rows go first: if a file then
 * fails to delete it is only wasted space, never a document without a file.
 */
export async function deleteWithFiles(
  documents: Prisma.DocumentWhereInput,
  deleteRows: () => Promise<unknown>,
): Promise<void> {
  const files = await prisma.document.findMany({
    where: documents,
    select: { storageKey: true },
  });

  await deleteRows();

  const results = await Promise.allSettled(
    files.map(({ storageKey }) => fileStorage.delete(storageKey)),
  );

  for (const result of results) {
    if (result.status === "rejected") {
      console.error("[STORAGE] Could not delete a file", result.reason);
    }
  }
}
