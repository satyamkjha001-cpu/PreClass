import "server-only";

import type { NextRequest } from "next/server";
import type { z } from "zod";
import { idParamSchema } from "@/lib/validations/common.schema";
import { AppError } from "@/server/errors/app-error";

/** Reads the JSON body and validates it. Throws a 400 error when invalid. */
export async function parseBody<Schema extends z.ZodType>(
  request: NextRequest,
  schema: Schema,
): Promise<z.output<Schema>> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    throw new AppError("Request body must be valid JSON", 400, "INVALID_JSON");
  }

  return schema.parse(body);
}

/**
 * Reads an uploaded form and validates it. The size is checked before the
 * body is read, so an oversized upload never fills the server's memory.
 */
export async function parseForm<Schema extends z.ZodType>(
  request: NextRequest,
  schema: Schema,
  maxBytes: number,
): Promise<z.output<Schema>> {
  const size = Number(request.headers.get("content-length"));

  if (!size) {
    throw new AppError("Upload size is missing", 411, "LENGTH_REQUIRED");
  }

  if (size > maxBytes) {
    throw new AppError("The upload is too large", 413, "UPLOAD_TOO_LARGE");
  }

  let form: FormData;

  try {
    form = await request.formData();
  } catch {
    throw new AppError("The upload could not be read", 400, "INVALID_FORM");
  }

  return schema.parse(Object.fromEntries(form));
}

/** Validates the URL query string. */
export function parseQuery<Schema extends z.ZodType>(
  request: NextRequest,
  schema: Schema,
): z.output<Schema> {
  return schema.parse(Object.fromEntries(request.nextUrl.searchParams));
}

/** The second argument of route handlers inside an [id] folder. */
export type IdContext = { params: Promise<{ id: string }> };

/** Validates the [id] route parameter as a UUID. */
export async function parseId(context: IdContext): Promise<string> {
  return idParamSchema.parse(await context.params).id;
}
