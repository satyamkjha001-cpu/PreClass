import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  assertCanManageLesson,
  getLesson,
} from "@/modules/lessons/lessons.service";
import { prisma } from "@/server/db/prisma";
import { ConflictError, NotFoundError } from "@/server/errors/app-error";
import type { AuthUser } from "@/server/middleware/authentication";
import {
  manageableBatch,
  viewableRevision,
  type Viewer,
} from "@/server/middleware/authorization";
import { canMoveRevision } from "./revisions.workflow";
import type {
  ChangeRevisionStatusInput,
  CreateRevisionInput,
  UpdateRevisionInput,
} from "./schemas/revisions.schema";

async function getManageableRevision(user: AuthUser, id: string) {
  const revision = await prisma.revisionMaterial.findFirst({
    where: {
      id,
      lesson: { topic: { course: { batch: manageableBatch(user) } } },
    },
    include: { lesson: { select: { topicId: true } } },
  });

  if (!revision) {
    throw new NotFoundError("Revision material");
  }

  return revision;
}

export async function listRevisions(user: Viewer, lessonId: string) {
  await getLesson(user, lessonId); // 404 when the lesson is not visible

  return prisma.revisionMaterial.findMany({
    where: { AND: [{ lessonId }, viewableRevision(user)] },
    omit: { content: true }, // Can be long; loaded with a single revision.
    orderBy: { createdAt: "asc" },
  });
}

/** Material with its full text. Students only get what is published. */
export function listRevisionContents(viewer: Viewer, lessonId: string) {
  return prisma.revisionMaterial.findMany({
    where: { AND: [{ lessonId }, viewableRevision(viewer)] },
    orderBy: { createdAt: "asc" },
  });
}

export async function getRevision(user: Viewer, id: string) {
  const revision = await prisma.revisionMaterial.findFirst({
    where: { AND: [{ id }, viewableRevision(user)] },
  });

  if (!revision) {
    throw new NotFoundError("Revision material");
  }

  return revision;
}

/** New material always starts as a DRAFT, which students cannot see. */
export async function createRevision(
  user: AuthUser,
  lessonId: string,
  input: CreateRevisionInput,
) {
  await assertCanManageLesson(user, lessonId);

  return prisma.revisionMaterial.create({
    data: { ...input, lessonId, createdById: user.id },
  });
}

/**
 * Saves changes only if the status is still the one we checked. Otherwise an
 * edit could slip into material that was approved or published meanwhile.
 */
async function updateIfStatusUnchanged(
  revision: { id: string; status: Prisma.RevisionMaterialModel["status"] },
  data: Prisma.RevisionMaterialUncheckedUpdateManyInput,
) {
  const { count } = await prisma.revisionMaterial.updateMany({
    where: { id: revision.id, status: revision.status },
    data,
  });

  if (count === 0) {
    throw new ConflictError(
      "The revision was changed by another request. Please try again",
    );
  }

  return prisma.revisionMaterial.findUniqueOrThrow({
    where: { id: revision.id },
  });
}

export async function updateRevision(
  user: AuthUser,
  id: string,
  input: UpdateRevisionInput,
) {
  const revision = await getManageableRevision(user, id);

  if (revision.status === "PUBLISHED") {
    throw new ConflictError("Unpublish this material before editing it");
  }

  // An approval covers the exact text reviewed, so an edit cancels it.
  return updateIfStatusUnchanged(revision, {
    ...input,
    status: "DRAFT",
    reviewedById: null,
    reviewedAt: null,
  });
}

export async function changeRevisionStatus(
  user: AuthUser,
  id: string,
  { status }: ChangeRevisionStatusInput,
) {
  const revision = await getManageableRevision(user, id);

  if (!canMoveRevision(revision.status, status)) {
    throw new ConflictError(
      `Revision material cannot move from ${revision.status} to ${status}`,
    );
  }

  if (status === "PUBLISHED") {
    const hasUnresolved = await prisma.topicPrerequisite.exists({
      topicId: revision.lesson.topicId,
      status: { not: "FOUND" },
    });

    if (hasUnresolved) {
      throw new ConflictError(
        "Resolve every weak or missing prerequisite before publishing",
      );
    }

    const hasSuggestions = await prisma.prerequisiteSuggestion.exists({
      topicId: revision.lesson.topicId,
      status: "PENDING",
    });

    if (hasSuggestions) {
      throw new ConflictError(
        "Accept or reject every AI suggestion before publishing",
      );
    }
  }

  const now = new Date();
  const isReview = revision.status === "IN_REVIEW" && status !== "DRAFT";

  return updateIfStatusUnchanged(revision, {
    status,
    publishedAt: status === "PUBLISHED" ? now : null,
    // Record who approved or rejected it; going back to DRAFT clears that.
    ...(isReview && { reviewedById: user.id, reviewedAt: now }),
    ...(status === "DRAFT" && { reviewedById: null, reviewedAt: null }),
  });
}

export async function deleteRevision(user: AuthUser, id: string) {
  await getManageableRevision(user, id);
  await prisma.revisionMaterial.delete({ where: { id } });
}
