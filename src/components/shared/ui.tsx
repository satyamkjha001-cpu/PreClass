import type { ReactNode } from "react";
import Link from "next/link";

/** Small layout pieces shared by the teacher and student pages. */

export function Card({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      {children}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
      {children}
    </p>
  );
}

/** Opens a PDF in a new tab. The server checks access on every request. */
export function PdfLink({ id, title }: { id: string; title: string }) {
  return (
    <a
      href={`/api/documents/${id}/file`}
      target="_blank"
      rel="noopener"
      className="font-medium text-indigo-600"
    >
      {title}
    </a>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-sm font-medium text-indigo-600">
      ← {children}
    </Link>
  );
}

export function Loading() {
  return (
    <p role="status" className="py-6 text-sm text-slate-500">
      Loading…
    </p>
  );
}
