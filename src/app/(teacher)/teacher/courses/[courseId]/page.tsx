import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import ActionButton from "@/components/shared/ActionButton";
import { BackLink, Card, EmptyState, Loading } from "@/components/shared/ui";
import { getCourseOutline } from "@/modules/courses/courses.service";
import CreateClassForm from "@/modules/lessons/components/CreateClassForm";
import CreateTopicForm from "@/modules/topics/components/CreateTopicForm";
import { isDsaCourse } from "@/modules/topics/dsa-outline";
import {
  orNotFound,
  parsePageId,
  requireTeacher,
} from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Course | PreClass" };

type CoursePageProps = { params: Promise<{ courseId: string }> };

async function CourseDetails({ params }: CoursePageProps) {
  const user = await requireTeacher();
  const courseId = parsePageId((await params).courseId);
  const course = await orNotFound(getCourseOutline(user, courseId));

  return (
    <>
      <BackLink href={`/teacher/classrooms/${course.batchId}`}>
        Classroom
      </BackLink>
      <h1 className="mt-4 text-3xl font-bold text-slate-900">{course.title}</h1>
      <p className="mt-2 text-slate-600">
        Add topics, then the classes of each topic. Open a class to add its
        revision material.
      </p>
      {!course.isPublished && (
        <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          This course is hidden from students. Publish it on the classroom page.
        </p>
      )}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        {course.topics.length === 0 ? (
          <EmptyState>No topics yet.</EmptyState>
        ) : (
          <div className="space-y-4">
            {course.topics.map((topic) => (
              <Card key={topic.id}>
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-semibold">{topic.title}</h2>
                  <ActionButton
                    path={`/api/topics/${topic.id}`}
                    method="DELETE"
                    confirmMessage={`Delete ${topic.title} with all its classes and material? This cannot be undone.`}
                  >
                    Delete topic
                  </ActionButton>
                </div>
                <ul className="mt-3 divide-y divide-slate-100">
                  {topic.lessons.map((lesson) => (
                    <li
                      key={lesson.id}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <Link
                        href={`/teacher/classes/${lesson.id}`}
                        className="min-w-0 flex-1 text-sm"
                      >
                        <span className="font-medium text-indigo-600">
                          {lesson.title}
                        </span>
                        <span className="block text-slate-500">
                          {lesson.isPublished ? "Visible" : "Hidden"} ·
                          published material: {lesson._count.revisionMaterials}
                        </span>
                      </Link>
                      <ActionButton
                        path={`/api/lessons/${lesson.id}`}
                        method="PATCH"
                        body={{ isPublished: !lesson.isPublished }}
                      >
                        {lesson.isPublished ? "Hide" : "Publish"}
                      </ActionButton>
                    </li>
                  ))}
                </ul>
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm font-medium text-slate-700">
                    Add a class to this topic
                  </summary>
                  <div className="mt-3">
                    <CreateClassForm topicId={topic.id} />
                  </div>
                </details>
              </Card>
            ))}
          </div>
        )}
        <div className="space-y-4">
          <Card>
            <h2 className="font-semibold">Add all topics</h2>
            <p className="mt-1 mb-4 text-sm text-slate-500">
              {isDsaCourse(course.title)
                ? "Adds the usual DSA topics in teaching order, with what to revise first."
                : `The AI lists the usual topics of “${course.title}”. Delete those you do not need.`}{" "}
              Each new topic gets a hidden “Class 1”, ready for your PDFs. Your
              own topics stay as they are.
            </p>
            <div className="flex *:text-left">
              <ActionButton
                path={`/api/courses/${courseId}/topics/outline`}
                method="POST"
                pendingText="Adding topics… this can take a minute"
              >
                Add all topics
              </ActionButton>
            </div>
          </Card>
          <Card>
            <CreateTopicForm courseId={courseId} />
          </Card>
        </div>
      </div>
    </>
  );
}

export default function CoursePage({ params }: CoursePageProps) {
  return (
    <AppShell home="/teacher">
      <Suspense fallback={<Loading />}>
        <CourseDetails params={params} />
      </Suspense>
    </AppShell>
  );
}
