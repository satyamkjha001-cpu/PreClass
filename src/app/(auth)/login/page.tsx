import type { Metadata } from "next";
import Link from "next/link";
import AuthCard from "@/modules/auth/components/AuthCard";
import LoginForm from "@/modules/auth/components/LoginForm";

export const metadata: Metadata = { title: "Teacher login | PreClass" };

export default function LoginPage() {
  return (
    <AuthCard title="Teacher login" description="Log in to manage your classrooms.">
      <LoginForm />
      <p className="mt-6 text-center text-sm text-slate-600">
        New to PreClass?{" "}
        <Link href="/register" className="font-semibold text-indigo-600">
          Create an account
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
