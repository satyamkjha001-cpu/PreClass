import type { ReactNode } from "react";
import Link from "next/link";

type AuthCardProps = {
  title: string;
  description: string;
  children: ReactNode;
};

/** The centered card used by the login and register pages. */
export default function AuthCard({
  title,
  description,
  children,
}: AuthCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Link
          href="/"
          className="text-sm font-semibold tracking-wide text-indigo-600"
        >
          PRECLASS
        </Link>
        <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-2 text-sm text-slate-500">{description}</p>
        {children}
        <p className="mt-6 text-center text-xs text-slate-400">
          AI suggests. Teachers approve. Students learn.
        </p>
      </section>
    </main>
  );
}
