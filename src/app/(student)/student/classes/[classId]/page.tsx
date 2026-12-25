import { Suspense } from "react";
import type { Metadata } from "next";
import AppShell from "@/components/layout/AppShell";
import { BackLink, Card, EmptyState, Loading } from "@/components/shared/ui";
import { getLesson } from "@/modules/lessons/lessons.service";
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
  const [topic, revisions] = await Promise.all([
    orNotFound(getTopic(viewer, lesson.topicId)),
    listRevisionContents(viewer, classId),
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
                <p className="mt-3 text-sm leading-6 whitespace-pre-wrap text-slate-700">
                  {content}
                </p>
              </Card>
            ))}
          </div>
        )}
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
