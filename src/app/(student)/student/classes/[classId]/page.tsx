import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import {
  BackLink,
  Card,
  EmptyState,
  Loading,
} from "@/components/shared/ui";
import { listDocuments } from "@/modules/documents/documents.service";
import { getLesson } from "@/modules/lessons/lessons.service";
import QuestionBank from "@/modules/questions/components/QuestionBank";
import { listAnswers } from "@/modules/questions/questions.service";
import NotesView from "@/modules/revisions/components/NotesView";
import { listRevisionContents } from "@/modules/revisions/revisions.service";
import { getTopic } from "@/modules/topics/topics.service";
import {
  getStudentViewer,
  orNotFound,
  parsePageId,
} from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Class | PreClass" };

type ClassPageProps = { params: Promise<{ classId: string }> };

async function ClassDetails({ params }: ClassPageProps) {
  const viewer = await getStudentViewer();
  const classId = parsePageId((await params).classId);
  const lesson = await orNotFound(getLesson(viewer, classId));
  const [topic, documents, revisions, answers] = await Promise.all([
    orNotFound(getTopic(viewer, lesson.topicId)),
    orNotFound(listDocuments(viewer, classId)),
    listRevisionContents(viewer, classId),
    orNotFound(listAnswers(viewer, classId)),
  ]);

  return (
    <>
      <BackLink href={`/student/classrooms/${topic.course.batchId}`}>
        Classroom
      </BackLink>
      <p className="mt-4 text-sm text-slate-500">{topic.title}</p>
      <h1 className="text-3xl font-bold text-slate-900">{lesson.title}</h1>
      {lesson.description && (
        <p className="mt-2 text-slate-600">{lesson.description}</p>
      )}

      {topic.prerequisites.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">Revise first</h2>
          <Card>
            <ol className="list-decimal space-y-3 pl-5">
              {topic.prerequisites.map(
                ({ id, explanation, prerequisiteTopic }) => (
                  <li key={id}>
                    <span className="font-medium">
                      {prerequisiteTopic.title}
                    </span>
                    {prerequisiteTopic.estimatedMinutes && (
                      <span className="text-sm text-slate-500">
                        {" "}
                        — {prerequisiteTopic.estimatedMinutes} minutes
                      </span>
                    )}
                    {explanation && (
                      <p className="text-sm text-slate-600">{explanation}</p>
                    )}
                  </li>
                ),
              )}
            </ol>
          </Card>
        </section>
      )}

      {documents.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-lg font-semibold">Lecture PDFs</h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {documents.map(({ id, title, pageCount, summary }) => (
              <li key={id}>
                <Link
                  href={`/student/documents/${id}`}
                  className="block h-full rounded-xl border border-slate-200 bg-white p-6 transition hover:border-indigo-400"
                >
                  <span className="font-semibold text-slate-900">{title}</span>
                  <span className="mt-1 block text-sm text-slate-500">
                    Pages: {pageCount}
                  </span>
                  {summary && (
                    <span className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">
                      {summary.overview}
                    </span>
                  )}
                  <span className="mt-3 block text-sm font-medium text-indigo-600">
                    {summary ? "Read summary and PDF" : "Read PDF"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold">Revision material</h2>
        {revisions.length === 0 ? (
          <EmptyState>
            Your teacher has not published material for this class yet.
          </EmptyState>
        ) : (
          <div className="space-y-4">
            {revisions.map(({ id, title, content }) => (
              <Card key={id}>
                <h3 className="font-semibold">{title}</h3>
                <div className="mt-3">
                  <NotesView content={content} />
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-lg font-semibold">Questions and answers</h2>
        <QuestionBank lessonId={classId} answers={answers} />
      </section>
    </>
  );
}

export default function ClassPage({ params }: ClassPageProps) {
  return (
    <AppShell home="/student">
      <Suspense fallback={<Loading />}>
        <ClassDetails params={params} />
      </Suspense>
    </AppShell>
  );
}
