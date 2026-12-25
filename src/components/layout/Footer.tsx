import Link from "next/link";
import CurrentYear from "@/components/layout/CurrentYear"


export default function Footer() {

  return (
    <footer className="border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-6 py-8 md:flex-row">
        <div>
          <h2 className="text-xl font-bold">
            Pre<span className="text-indigo-600">Class</span>
          </h2>
          <p className="mt-2 text-sm text-gray-500">
            Learn smarter. Build stronger foundations.
          </p>
        </div>

        <div className="flex gap-6 text-sm text-gray-500">
          <Link href="/">Home</Link>
          <Link href="#features">Features</Link>
          <Link href="#how-it-works">How it works</Link>
        </div>
      </div>

      <div className="border-t border-gray-100 py-4 text-center text-xs text-gray-400">
        © <CurrentYear/> PreClass. All rights reserved.
      </div>
    </footer>
  );
}
