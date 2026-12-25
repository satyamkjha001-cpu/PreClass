import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AppShell from "@/components/layout/AppShell";
import ActionButton from "@/components/shared/ActionButton";
import { Card, EmptyState, Loading } from "@/components/shared/ui";
import { listBatches } from "@/modules/batches/batches.service";
import JoinClassroomForm from "@/modules/batches/components/JoinClassroomForm";
import { getStudentViewer } from "@/server/auth/current-user";

export const metadata: Metadata = { title: "My classrooms | PreClass" };

async function ClassroomList() {
  const viewer = await getStudentViewer();
  const { items } = await listBatches(viewer, { page: 1, limit: 100 });

  if (items.length === 0) {
    return (
      <EmptyState>
        No classrooms yet. Enter the code your teacher gave you.
      </EmptyState>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((classroom) => (
        <li key={classroom.id}>
          <Card>
            <div className="flex items-center justify-between gap-4">
              <Link
                href={`/student/classrooms/${classroom.id}`}
                className="min-w-0 flex-1"
              >
                <span className="font-semibold text-indigo-600">
                  {classroom.name}
                </span>
                {classroom.description && (
                  <span className="mt-1 block text-sm text-slate-500">
                    {classroom.description}
                  </span>
                )}
              </Link>
              <ActionButton
                path="/api/student/classrooms"
                method="DELETE"
                body={{ code: classroom.joinCode }}
                confirmMessage={`Remove ${classroom.name} from this device? You can enter it again with the code.`}
              >
                Leave
              </ActionButton>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export default function StudentPage() {
  return (
    <AppShell home="/student">
      <h1 className="text-3xl font-bold text-slate-900">My classrooms</h1>
      <p className="mt-2 text-slate-600">
        Enter a classroom with its code. You can enter more than one, and this
        device remembers them.
      </p>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
        <Suspense fallback={<Loading />}>
          <ClassroomList />
        </Suspense>
        <Card>
          <JoinClassroomForm />
        </Card>
      </div>
    </AppShell>
  );
}
