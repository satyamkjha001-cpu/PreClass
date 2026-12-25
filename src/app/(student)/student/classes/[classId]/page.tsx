import { Suspense } from "react";

type ClassPageProps = {
  params: Promise<{
    classId: string;
  }>;
};

async function ClassId({ params }: ClassPageProps) {
  const { classId } = await params;

  return <>{classId}</>;
}

export default function ClassPage({ params }: ClassPageProps) {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <section className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold tracking-wide text-indigo-600">
          PRECLASS
        </p>

        <h1 className="mt-4 text-3xl font-bold text-slate-900">
          Classroom
        </h1>

        <p className="mt-2 text-slate-600">
          Class ID:{" "}
          {/* The ID is only known per request; the rest is prerendered. */}
          <Suspense fallback="…">
            <ClassId params={params} />
          </Suspense>
        </p>
      </section>
    </main>
  );
}
