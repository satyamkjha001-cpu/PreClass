import ActionButton from "@/components/shared/ActionButton";
import type { RevisionStatus } from "@/generated/prisma/enums";

type Step = { to: RevisionStatus; label: string };

// The buttons offered in each status. The server checks every move again
// using revisions.workflow.ts.
const NEXT_STEPS: Record<RevisionStatus, Step[]> = {
  DRAFT: [{ to: "IN_REVIEW", label: "Start review" }],
  IN_REVIEW: [
    { to: "APPROVED", label: "Approve" },
    { to: "REJECTED", label: "Reject" },
  ],
  APPROVED: [{ to: "PUBLISHED", label: "Publish" }],
  PUBLISHED: [{ to: "APPROVED", label: "Unpublish" }],
  REJECTED: [{ to: "DRAFT", label: "Back to draft" }],
};

export const STATUS_LABELS: Record<RevisionStatus, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  APPROVED: "Approved, not visible to students",
  PUBLISHED: "Published, visible to students",
  REJECTED: "Rejected",
};

type MaterialActionsProps = { id: string; status: RevisionStatus };

export default function MaterialActions({ id, status }: MaterialActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {NEXT_STEPS[status].map(({ to, label }) => (
        <ActionButton
          key={to}
          path={`/api/revisions/${id}/status`}
          method="POST"
          body={{ status: to }}
        >
          {label}
        </ActionButton>
      ))}
      <ActionButton
        path={`/api/revisions/${id}`}
        method="DELETE"
        confirmMessage="Delete this material? This cannot be undone."
      >
        Delete
      </ActionButton>
    </div>
  );
}
