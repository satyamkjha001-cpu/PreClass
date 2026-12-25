export default function StudentEntryPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold tracking-wide text-indigo-600">
          PRECLASS
        </p>

        <h1 className="mt-6 text-3xl font-bold text-slate-900">
          Enter your classroom
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          Enter your batch code and passcode to access your revision material.
        </p>

        <form className="mt-8 space-y-5">
          <div>
            <label htmlFor="batch-code" className="mb-2 block text-sm font-medium text-slate-700">
              Batch code
            </label>
            <input
              id="batch-code"
              name="batchCode"
              type="text"
              placeholder="Enter batch code"
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label htmlFor="passcode" className="mb-2 block text-sm font-medium text-slate-700">
              Batch passcode
            </label>
            <input
              id="passcode"
              name="passcode"
              type="password"
              placeholder="Enter passcode"
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <button
            type="button"
            disabled
            className="w-full cursor-not-allowed rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white opacity-70"
          >
            Classroom access coming soon
          </button>
        </form>
      </section>
    </main>
  );
}
