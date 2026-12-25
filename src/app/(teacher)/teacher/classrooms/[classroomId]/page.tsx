import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import ActionButton from "@/components/shared/ActionButton";
import { BackLink, Card, EmptyState, Loading } from "@/components/shared/ui";
import { getBatch } from "@/modules/batches/batches.service";
import { formatJoinCode } from "@/modules/batches/join-code";
import CreateCourseForm from "@/modules/courses/components/CreateCourseForm";
import { listCourses } from "@/modules/courses/courses.service";
import {
  orNotFound,
  parsePageId,
  requireTeacher,
} from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Classroom | PreClass" };

type ClassroomPageProps = { params: Promise<{ classroomId: string }> };

async function ClassroomDetails({ params }: ClassroomPageProps) {
  const user = await requireTeacher();
  const classroomId = parsePageId((await params).classroomId);
  const [classroom, courses] = await orNotFound(
    Promise.all([getBatch(user, classroomId), listCourses(user, classroomId)]),
  );

  return (
    <>
      <h1 className="mt-4 text-3xl font-bold text-slate-900">
        {classroom.name}
      </h1>
      {classroom.description && (
        <p className="mt-2 text-slate-600">{classroom.description}</p>
      )}

      <div className="mt-6">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">
                Classroom code: share it with your students
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold">
                {formatJoinCode(classroom.joinCode)}
              </p>
            </div>
            <ActionButton
              path={`/api/batches/${classroomId}/join-code`}
              method="POST"
              confirmMessage="Create a new code? The old code stops working, and every student must enter the new one."
            >
              New code
            </ActionButton>
          </div>
        </Card>
      </div>

      <h2 className="mt-10 mb-4 text-lg font-semibold">Courses</h2>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        {courses.length === 0 ? (
          <EmptyState>No courses yet.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {courses.map((course) => (
              <li key={course.id}>
                <Card>
                  <div className="flex items-center justify-between gap-4">
                    <Link
                      href={`/teacher/courses/${course.id}`}
                      className="min-w-0 flex-1"
                    >
                      <span className="font-semibold text-indigo-600">
                        {course.title}
                      </span>
                      <span className="mt-1 block text-sm text-slate-500">
                        {course.isPublished
                          ? "Visible to students"
                          : "Hidden from students"}
                      </span>
                    </Link>
                    <ActionButton
                      path={`/api/courses/${course.id}`}
                      method="PATCH"
                      body={{ isPublished: !course.isPublished }}
                    >
                      {course.isPublished ? "Hide" : "Publish"}
                    </ActionButton>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
        <Card>
          <CreateCourseForm batchId={classroomId} />
        </Card>
      </div>
    </>
  );
}

export default function ClassroomPage({ params }: ClassroomPageProps) {
  return (
    <AppShell home="/teacher">
      <BackLink href="/teacher">My classrooms</BackLink>
      <Suspense fallback={<Loading />}>
        <ClassroomDetails params={params} />
      </Suspense>
    </AppShell>
  );
}
