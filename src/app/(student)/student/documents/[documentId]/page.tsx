import { Suspense } from "react";
import type { Metadata } from "next";
import AppShell from "@/components/layout/AppShell";
import { BackLink, Loading } from "@/components/shared/ui";
import DocumentReader from "@/modules/documents/components/DocumentReader";
import { getDocument } from "@/modules/documents/documents.service";
import {
  getStudentViewer,
  orNotFound,
  parsePageId,
} from "@/server/auth/current-user";

export const metadata: Metadata = { title: "PDF | PreClass" };

type DocumentPageProps = { params: Promise<{ documentId: string }> };

async function DocumentDetails({ params }: DocumentPageProps) {
  const viewer = await getStudentViewer();
  const id = parsePageId((await params).documentId);
  const { title, pageCount, summary, lesson } = await orNotFound(
    getDocument(viewer, id),
  );

  return (
    <>
      <BackLink href={`/student/classes/${lesson.id}`}>{lesson.title}</BackLink>
      <p className="mt-4 text-sm text-slate-500">
        {lesson.topic.title} · Pages: {pageCount}
      </p>
      <h1 className="mb-6 text-3xl font-bold text-slate-900">{title}</h1>
      <DocumentReader id={id} title={title} summary={summary} />
    </>
  );
}

export default function DocumentPage({ params }: DocumentPageProps) {
  return (
    <AppShell home="/student">
      <Suspense fallback={<Loading />}>
        <DocumentDetails params={params} />
      </Suspense>
    </AppShell>
  );
}
