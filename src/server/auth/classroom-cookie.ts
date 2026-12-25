import "server-only";

import type { NextResponse } from "next/server";
import { joinCodeSchema } from "@/modules/batches/schemas/batches.schema";
import { getEnv } from "@/server/config/env";

/**
 * Remembers which classrooms a student entered on this device.
 *
 * The cookie holds the classroom codes themselves, and every request looks
 * them up again. It therefore needs no signature (knowing a code is what
 * grants access), and replacing a code locks out its old holders at once.
 */
export const CLASSROOM_COOKIE = "preclass_classrooms";

const SEPARATOR = ".";
const MAX_CLASSROOMS = 20;
const SIX_MONTHS_IN_SECONDS = 60 * 60 * 24 * 180;

/** Reads the codes and drops anything that is not a well-formed code. */
export function parseClassroomCookie(value: string | undefined): string[] {
  return (value ?? "")
    .split(SEPARATOR)
    .slice(0, MAX_CLASSROOMS)
    .flatMap((code) => joinCodeSchema.safeParse(code).data ?? []);
}

/** The newest code goes first; the oldest are dropped above the limit. */
export function addClassroom(codes: string[], code: string): string[] {
  return [code, ...codes.filter((other) => other !== code)].slice(
    0,
    MAX_CLASSROOMS,
  );
}

export function setClassroomCookie(response: NextResponse, codes: string[]) {
  response.cookies.set(CLASSROOM_COOKIE, codes.join(SEPARATOR), {
    httpOnly: true,
    secure: getEnv().COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    maxAge: codes.length > 0 ? SIX_MONTHS_IN_SECONDS : 0,
  });
}
