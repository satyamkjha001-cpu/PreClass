import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import { BackLink, Card, EmptyState, Loading } from "@/components/shared/ui";
import { getBatch } from "@/modules/batches/batches.service";
import { listCourseOutlines } from "@/modules/courses/courses.service";
import {
  getStudentViewer,
  orNotFound,
  parsePageId,
} from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Classroom | PreClass" };

type ClassroomPageProps = { params: Promise<{ classroomId: string }> };

async function ClassroomDetails({ params }: ClassroomPageProps) {
  const viewer = await getStudentViewer();
  const classroomId = parsePageId((await params).classroomId);
  const classroom = await orNotFound(getBatch(viewer, classroomId));
  const outlines = await listCourseOutlines(viewer, classroomId);

  // Topics without a published class would only be empty headings.
  const courses = outlines
    .map((course) => ({
      ...course,
      topics: course.topics.filter(({ lessons }) => lessons.length > 0),
    }))
    .filter(({ topics }) => topics.length > 0);

  return (
    <>
      <h1 className="mt-4 text-3xl font-bold text-slate-900">
        {classroom.name}
      </h1>
      <p className="mt-2 text-slate-600">Teacher: {classroom.teacher.name}</p>

      {courses.length === 0 && (
        <div className="mt-8">
          <EmptyState>No classes have been published yet.</EmptyState>
        </div>
      )}

      {courses.map((course) => (
        <section key={course.id} className="mt-10">
          <h2 className="mb-4 text-xl font-semibold">{course.title}</h2>
          <div className="space-y-4">
            {course.topics.map((topic) => (
              <Card key={topic.id}>
                <h3 className="font-semibold">{topic.title}</h3>
                <ul className="mt-3 divide-y divide-slate-100">
                  {topic.lessons.map((lesson) => (
                    <li key={lesson.id}>
                      <Link
                        href={`/student/classes/${lesson.id}`}
                        className="flex justify-between gap-4 py-3 text-sm hover:text-indigo-600"
                      >
                        <span>{lesson.title}</span>
                        <span className="shrink-0 text-slate-500">
                          Material: {lesson._count.revisionMaterials}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

export default function ClassroomPage({ params }: ClassroomPageProps) {
  return (
    <AppShell home="/student">
      <BackLink href="/student">My classrooms</BackLink>
      <Suspense fallback={<Loading />}>
        <ClassroomDetails params={params} />
      </Suspense>
    </AppShell>
  );
}
