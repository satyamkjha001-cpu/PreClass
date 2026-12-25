import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import {
  BookOpen,
  Brain,
  GraduationCap,
  Network,
} from "lucide-react";

const features = [
  {
    icon: Network,
    title: "Prerequisite-based learning",
    description: "Understand the concepts you need before moving to advanced topics.",
  },
  {
    icon: Brain,
    title: "Smart revision",
    description:
      "Revisit important concepts and strengthen your understanding.",
  },
  {
    icon: BookOpen,
    title: "Organized resources",
    description:
      "Access notes, documents and learning materials in one place.",
  },
  {
    icon: GraduationCap,
    title: "Student and teacher spaces",
    description:
      "A connected learning environment for students and teachers.",
  },
];

export default function HomePage() {
  return (
    <>
      <Navbar />

      <main>
        <section className="bg-gradient-to-b from-indigo-50 to-white px-6 py-24">
          <div className="mx-auto max-w-7xl text-center">
            <span className="inline-block rounded-full bg-indigo-100 px-4 py-2 text-sm font-semibold text-indigo-700">
              A smarter way to learn
            </span>

            <h1 className="mx-auto mt-8 max-w-4xl text-5xl font-bold tracking-tight text-gray-900 md:text-7xl">
              Build strong foundations.
              <span className="block text-indigo-600">
                Learn without gaps.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-gray-600">
              PreClass helps students understand prerequisite concepts,
              organize learning resources and revise topics systematically.
            </p>

            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <Link
                href="/student"
                className="rounded-xl bg-indigo-600 px-7 py-4 font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700"
              >
                Enter your classroom
              </Link>

              <Link
                href="#features"
                className="rounded-xl border border-gray-300 bg-white px-7 py-4 font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Explore Features
              </Link>
            </div>
          </div>
        </section>

        <section id="features" className="px-6 py-24">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold text-gray-900 md:text-4xl">
                Everything you need to learn better
              </h2>

              <p className="mt-4 text-gray-600">
                A structured learning environment designed around
                understanding, not memorization.
              </p>
            </div>

            <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((feature) => {
                const Icon = feature.icon;

                return (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-gray-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div className="inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-600">
                      <Icon size={25} />
                    </div>

                    <h3 className="mt-6 text-lg font-bold text-gray-900">
                      {feature.title}
                    </h3>

                    <p className="mt-3 text-sm leading-6 text-gray-600">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="bg-gray-50 px-6 py-24">
          <div className="mx-auto max-w-4xl text-center">

            <h2 className="text-3xl font-bold text-gray-900">
              Learn in the right sequence
            </h2>

            <p className="mt-5 leading-7 text-gray-600">
              Identify knowledge gaps, revise prerequisite concepts
              and progress towards more advanced learning.
            </p>

          </div>
        </section>
      </main>

      {/* FOOTER */}

      <Footer />
    </>
  );
}
