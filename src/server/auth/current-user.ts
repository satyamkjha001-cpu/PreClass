import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { idParamSchema } from "@/lib/validations/common.schema";
import {
  CLASSROOM_COOKIE,
  parseClassroomCookie,
} from "@/server/auth/classroom-cookie";
import { getEnv } from "@/server/config/env";
import { NotFoundError } from "@/server/errors/app-error";
import { findSessionUser } from "@/server/middleware/authentication";
import type { StudentViewer } from "@/server/middleware/authorization";

/**
 * Helpers for pages. API routes use requireUser() instead.
 * Reading cookies is request-time work, so call these inside <Suspense>.
 */

/** The signed-in teacher. cache() avoids repeated lookups in one render. */
export const requireTeacher = cache(async () => {
  const token = (await cookies()).get(getEnv().COOKIE_NAME)?.value;

  return (await findSessionUser(token)) ?? redirect("/login");
});

/** The student on this device, with the classroom codes they entered. */
export async function getStudentViewer(): Promise<StudentViewer> {
  const value = (await cookies()).get(CLASSROOM_COOKIE)?.value;

  return { role: "STUDENT", joinCodes: parseClassroomCookie(value) };
}

/** Shows the 404 page when an ID in the URL is not a valid UUID. */
export function parsePageId(id: string): string {
  return idParamSchema.safeParse({ id }).data?.id ?? notFound();
}

/** Shows the 404 page when a service reports that something was not found. */
export async function orNotFound<T>(result: Promise<T>): Promise<T> {
  try {
    return await result;
  } catch (error) {
    if (error instanceof NotFoundError) {
      notFound();
    }

    throw error;
  }
}
