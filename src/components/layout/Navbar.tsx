import Link from "next/link";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="text-2xl font-bold tracking-tight">
          Pre<span className="text-indigo-600">Class</span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-medium text-gray-600 md:flex">
          <Link href="#features" className="hover:text-indigo-600">
            Features
          </Link>
          <Link href="#how-it-works" className="hover:text-indigo-600">
            How it works
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm font-semibold hover:bg-gray-100"
          >
            Teacher login
          </Link>

          <Link
            href="/student"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Enter classroom
          </Link>
        </div>
      </nav>
    </header>
  );
}
