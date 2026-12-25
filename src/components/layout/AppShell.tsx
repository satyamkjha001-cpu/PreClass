import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import LogoutButton from "@/modules/auth/components/LogoutButton";
import { getProfile } from "@/modules/users/users.service";
import { requireTeacher } from "@/server/auth/current-user";

async function TeacherName() {
  const { name } = await getProfile(await requireTeacher());

  return <span className="truncate text-sm text-slate-600">{name}</span>;
}

type AppShellProps = {
  home: "/student" | "/teacher";
  children: ReactNode;
};

/** Header and page frame. Only teachers have an account to show. */
export default function AppShell({ home, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-6">
          <Link href={home} className="text-xl font-bold">
            Pre<span className="text-indigo-600">Class</span>
          </Link>
          {home === "/teacher" && (
            <div className="flex min-w-0 items-center gap-4">
              <Suspense fallback={null}>
                <TeacherName />
              </Suspense>
              <LogoutButton />
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
    </div>
  );
}
