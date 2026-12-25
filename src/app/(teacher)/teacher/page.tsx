import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import { Card, EmptyState, Loading } from "@/components/shared/ui";
import { listBatches } from "@/modules/batches/batches.service";
import CreateClassroomForm from "@/modules/batches/components/CreateClassroomForm";
import { formatJoinCode } from "@/modules/batches/join-code";
import { requireTeacher } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "My classrooms | PreClass" };

async function ClassroomList() {
  const user = await requireTeacher();
  const { items, total } = await listBatches(user, { page: 1, limit: 100 });

  if (total === 0) {
    return <EmptyState>No classrooms yet. Create your first one.</EmptyState>;
  }

  return (
    <>
      <ul className="space-y-3">
        {items.map((classroom) => (
          <li key={classroom.id}>
            <Link
              href={`/teacher/classrooms/${classroom.id}`}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 transition hover:border-indigo-300"
            >
              <span className="min-w-0">
                <span className="font-semibold text-slate-900">
                  {classroom.name}
                </span>
                {classroom.description && (
                  <span className="mt-1 block text-sm text-slate-500">
                    {classroom.description}
                  </span>
                )}
              </span>
              <span className="shrink-0 font-mono text-sm text-slate-600">
                {formatJoinCode(classroom.joinCode)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {total > items.length && (
        <p className="mt-3 text-sm text-slate-500">
          Showing the newest {items.length} of {total} classrooms.
        </p>
      )}
    </>
  );
}

export default function TeacherDashboardPage() {
  return (
    <AppShell home="/teacher">
      <h1 className="text-3xl font-bold text-slate-900">My classrooms</h1>
      <p className="mt-2 text-slate-600">
        Students enter a classroom with its code.
      </p>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <Suspense fallback={<Loading />}>
          <div>
            <ClassroomList />
          </div>
        </Suspense>
        <Card>
          <CreateClassroomForm />
        </Card>
      </div>
    </AppShell>
  );
}
