import { Suspense } from "react";
import type { Metadata } from "next";
import AppShell from "@/components/layout/AppShell";
import ActionButton from "@/components/shared/ActionButton";
import {
  BackLink,
  Card,
  EmptyState,
  Loading,
  PdfLink,
} from "@/components/shared/ui";
import ImportPdfForm from "@/modules/documents/components/ImportPdfForm";
import UploadPdfForm from "@/modules/documents/components/UploadPdfForm";
import { listDocuments } from "@/modules/documents/documents.service";
import {
  getLesson,
  listManageableLessons,
} from "@/modules/lessons/lessons.service";
import MaterialActions, {
  STATUS_LABELS,
} from "@/modules/revisions/components/MaterialActions";
import MaterialForm from "@/modules/revisions/components/MaterialForm";
import QuestionCard from "@/modules/questions/components/QuestionCard";
import { listQuestions } from "@/modules/questions/questions.service";
import { listRevisionContents } from "@/modules/revisions/revisions.service";
import SuggestionCard from "@/modules/suggestions/components/SuggestionCard";
import { listPendingSuggestions } from "@/modules/suggestions/suggestions.service";
import AddPrerequisiteForm from "@/modules/topics/components/AddPrerequisiteForm";
import { getTopic, listTopics } from "@/modules/topics/topics.service";
import {
  orNotFound,
  parsePageId,
  requireTeacher,
} from "@/server/auth/current-user";

export const metadata: Metadata = { title: "Class | PreClass" };

type ClassPageProps = { params: Promise<{ classId: string }> };

async function ClassDetails({ params }: ClassPageProps) {
  const user = await requireTeacher();
  const classId = parsePageId((await params).classId);
  const lesson = await orNotFound(getLesson(user, classId));
  const topic = await orNotFound(getTopic(user, lesson.topicId));
  const [courseTopics, documents, materials, suggestions, questions, classes] =
    await Promise.all([
    listTopics(user, topic.courseId),
    listDocuments(user, classId),
    listRevisionContents(user, classId),
    listPendingSuggestions(user, topic.id),
    listQuestions(user, topic.id),
    listManageableLessons(user),
  ]);

  // Offer the course's other topics that are not linked yet.
  const linkedIds = new Set([
    topic.id,
    ...topic.prerequisites.map((link) => link.prerequisiteTopicId),
  ]);
  const options = courseTopics
    .filter(({ id }) => !linkedIds.has(id))
    .map(({ id, title }) => ({ id, title }));

  return (
    <>
      <BackLink href={`/teacher/courses/${topic.courseId}`}>Course</BackLink>
      <p className="mt-4 text-sm text-slate-500">{topic.title}</p>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-slate-900">{lesson.title}</h1>
        <ActionButton
          path={`/api/lessons/${classId}`}
          method="PATCH"
          body={{ isPublished: !lesson.isPublished }}
        >
          {lesson.isPublished ? "Hide class" : "Publish class"}
        </ActionButton>
      </div>

      <h2 className="mt-10 mb-4 text-lg font-semibold">Lecture PDFs</h2>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        {documents.length === 0 ? (
          <EmptyState>No PDFs yet.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {documents.map((document) => (
              <li key={document.id}>
                <Card>
                  <PdfLink id={document.id} title={document.title} />
                  <p className="mt-1 text-sm text-slate-500">
                    Pages: {document.pageCount} ·{" "}
                    {document.isPublished
                      ? "Visible to students"
                      : "Hidden from students"}
                  </p>
                  {document.failureReason && (
                    <p className="mt-1 text-sm text-amber-700">
                      {document.failureReason}
                    </p>
                  )}
                  {document.suggestionsRequestedAt && (
                    <p className="mt-1 text-sm text-slate-500">
                      Checked by AI. New suggestions appear under “Revise
                      first”.
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2 *:text-left">
                    {document.status === "PROCESSED" && (
                      <ActionButton
                        path={`/api/documents/${document.id}/suggestions`}
                        method="POST"
                        pendingText="Reading the PDF… this can take a minute"
                      >
                        Suggest prerequisites
                      </ActionButton>
                    )}
                    <ActionButton
                      path={`/api/documents/${document.id}`}
                      method="PATCH"
                      body={{ isPublished: !document.isPublished }}
                    >
                      {document.isPublished
                        ? "Hide from students"
                        : "Show to students"}
                    </ActionButton>
                    <ActionButton
                      path={`/api/documents/${document.id}`}
                      method="DELETE"
                      confirmMessage={`Delete ${document.title}? This cannot be undone.`}
                    >
                      Delete
                    </ActionButton>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-4">
          <Card>
            <UploadPdfForm lessonId={classId} />
          </Card>
          <Card>
            <h3 className="mb-4 font-semibold">Add from Google</h3>
            <ImportPdfForm lessonId={classId} classes={classes} />
          </Card>
        </div>
      </div>

      <h2 className="mt-10 mb-1 text-lg font-semibold">Revise first</h2>
      <p className="mb-4 text-sm text-slate-500">
        Prerequisites belong to the topic, so every class in {topic.title}{" "}
        shows them.
      </p>
      {suggestions.length > 0 && (
        <section className="mb-8">
          <h3 className="mb-1 font-semibold">AI suggestions to review</h3>
          <p className="mb-3 text-sm text-slate-500">
            Students cannot see these. Decide on all of them before publishing
            revision material.
          </p>
          <ul className="space-y-3">
            {suggestions.map((suggestion) => (
              <li key={suggestion.id}>
                <SuggestionCard suggestion={suggestion} options={options} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        {topic.prerequisites.length === 0 ? (
          <EmptyState>No prerequisites yet.</EmptyState>
        ) : (
          <ul className="space-y-3">
            {topic.prerequisites.map((link) => (
              <li key={link.id}>
                <Card>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">
                        {link.prerequisiteTopic.title}
                      </p>
                      {link.explanation && (
                        <p className="text-sm text-slate-600">
                          {link.explanation}
                        </p>
                      )}
                    </div>
                    <ActionButton
                      path={`/api/topics/${topic.id}/prerequisites/${link.prerequisiteTopicId}`}
                      method="DELETE"
                    >
                      Remove
                    </ActionButton>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
        <Card>
          {options.length === 0 ? (
            <p className="text-sm text-slate-500">
              Add more topics to the course to use them as prerequisites.
            </p>
          ) : (
            <AddPrerequisiteForm topicId={topic.id} options={options} />
          )}
        </Card>
      </div>

      <h2 className="mt-10 mb-4 text-lg font-semibold">Revision material</h2>
      <div className="space-y-4">
        {materials.map((material) => (
          <Card key={material.id}>
            <h3 className="font-semibold">{material.title}</h3>
            <p className="mt-1 text-sm text-slate-500">
              {STATUS_LABELS[material.status]}
              {material.aiModel && " · Written by AI"}
              {material.aiModel &&
                ["DRAFT", "IN_REVIEW"].includes(material.status) &&
                ". Check the facts before approving"}
            </p>
            <p className="my-4 text-sm leading-6 whitespace-pre-wrap text-slate-700">
              {material.content}
            </p>
            <MaterialActions id={material.id} status={material.status} />
            {material.status !== "PUBLISHED" && (
              <details className="mt-4">
                <summary className="cursor-pointer text-sm font-medium text-slate-700">
                  Edit (returns it to draft)
                </summary>
                <div className="mt-3">
                  {/* A new key loads the saved text into the form again. */}
                  <MaterialForm
                    key={material.updatedAt.toISOString()}
                    lessonId={classId}
                    material={{
                      id: material.id,
                      title: material.title,
                      content: material.content,
                    }}
                  />
                </div>
              </details>
            )}
          </Card>
        ))}
        <Card>
          <h3 className="font-semibold">Write notes with AI</h3>
          <p className="mt-1 mb-4 text-sm text-slate-500">
            The AI drafts notes about the topics under “Revise first”, using
            this class&apos;s PDFs. Students see them only after you approve and
            publish.
          </p>
          <div className="flex *:text-left">
            <ActionButton
              path={`/api/lessons/${classId}/revisions/ai`}
              method="POST"
              pendingText="Writing notes… this can take a minute"
            >
              Write a draft
            </ActionButton>
          </div>
        </Card>
        <Card>
          <h3 className="mb-4 font-semibold">Add your own material</h3>
          <MaterialForm lessonId={classId} />
        </Card>
      </div>

      <h2 className="mt-10 text-lg font-semibold">Student questions</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">
        The AI answers new questions right away, and every class in {topic.title}{" "}
        shares the answers. Students see “Not checked yet” until you approve.
      </p>
      {questions.length === 0 ? (
        <EmptyState>No questions yet.</EmptyState>
      ) : (
        <ul className="space-y-3">
          {questions.map(({ updatedAt, ...question }) => (
            <li key={question.id}>
              {/* A new key loads the saved text into the form again. */}
              <QuestionCard key={updatedAt.toISOString()} question={question} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function ClassPage({ params }: ClassPageProps) {
  return (
    <AppShell home="/teacher">
      <Suspense fallback={<Loading />}>
        <ClassDetails params={params} />
      </Suspense>
    </AppShell>
  );
}
