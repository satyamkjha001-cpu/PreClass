import type { Metadata } from "next";
import Link from "next/link";
import AuthCard from "@/modules/auth/components/AuthCard";
import RegisterForm from "@/modules/auth/components/RegisterForm";

export const metadata: Metadata = { title: "Create account | PreClass" };

export default function RegisterPage() {
  return (
    <AuthCard
      title="Create a teacher account"
      description="Create classrooms and share revision material with students."
    >
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-indigo-600">
          Log in
        </Link>
      </p>
      <p className="mt-3 text-center text-sm text-slate-600">
        Student?{" "}
        <Link href="/student" className="font-semibold text-indigo-600">
          Enter your classroom with a code
        </Link>
      </p>
    </AuthCard>
  );
}
