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
