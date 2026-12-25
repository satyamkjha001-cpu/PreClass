import type { RevisionStatus } from "@/generated/prisma/enums";

/**
 * "AI suggests. Teachers approve. Students learn."
 *
 *   DRAFT -> IN_REVIEW -> APPROVED -> PUBLISHED
 *                      -> REJECTED -> DRAFT
 *
 * Nothing can be published without being approved first. Moving PUBLISHED
 * back to APPROVED hides the material from students again.
 */
const ALLOWED_MOVES: Record<RevisionStatus, readonly RevisionStatus[]> = {
  DRAFT: ["IN_REVIEW"],
  IN_REVIEW: ["APPROVED", "REJECTED", "DRAFT"],
  APPROVED: ["PUBLISHED", "DRAFT"],
  PUBLISHED: ["APPROVED"],
  REJECTED: ["DRAFT"],
};

export function canMoveRevision(
  from: RevisionStatus,
  to: RevisionStatus,
): boolean {
  return ALLOWED_MOVES[from].includes(to);
}
