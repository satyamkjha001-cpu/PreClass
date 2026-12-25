export default function TeacherDashboardPage() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-5xl">
        <p className="text-sm font-semibold tracking-wide text-indigo-600">
          PRECLASS / TEACHER
        </p>

        <h1 className="mt-4 text-3xl font-bold text-slate-900">
          Teacher dashboard
        </h1>

        <p className="mt-2 text-slate-600">
          Manage batches, classroom documents and upcoming lessons.
        </p>

        <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Batches", "Create and manage student batches."],
            ["Documents", "Upload and organize classroom PDFs."],
            ["Revision cards", "Review and publish prerequisite notes."],
          ].map(([title, description]) => (
            <article
              key={title}
              className="rounded-xl border border-slate-200 bg-white p-6"
            >
              <h2 className="font-semibold text-slate-900">{title}</h2>
              <p className="mt-2 text-sm text-slate-500">{description}</p>
              <span className="mt-5 inline-block text-xs font-medium text-indigo-600">
                Coming soon
              </span>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
