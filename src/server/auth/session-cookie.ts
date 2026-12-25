import "server-only";

import { decodeJwt } from "jose";
import type { NextResponse } from "next/server";
import { getEnv } from "@/server/config/env";

function baseCookieOptions() {
  return {
    httpOnly: true, // Not readable by JavaScript, which limits XSS damage.
    secure: getEnv().COOKIE_SECURE,
    sameSite: "lax", // Not sent with cross-site POST requests (CSRF).
    path: "/",
  } as const;
}

/** Stores the session token in a cookie that expires with the token. */
export function setSessionCookie(response: NextResponse, token: string) {
  const { exp } = decodeJwt(token);

  response.cookies.set(getEnv().COOKIE_NAME, token, {
    ...baseCookieOptions(),
    expires: exp ? new Date(exp * 1000) : undefined,
  });
}

export function clearSessionCookie(response: NextResponse) {
  response.cookies.set(getEnv().COOKIE_NAME, "", {
    ...baseCookieOptions(),
    maxAge: 0,
  });
}
