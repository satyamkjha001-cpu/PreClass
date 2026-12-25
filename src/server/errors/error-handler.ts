import "server-only";

import { ZodError } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { AppError } from "./app-error";
import { HTTP_STATUS } from "@/server/http/http-status";
import { errorResponse } from "@/server/http/api-response";

export function handleApiError(error: unknown) {
  if (error instanceof AppError) {
    return errorResponse(
      error.message,
      error.details,
      error.statusCode,
    );
  }

  if (error instanceof ZodError) {
    return errorResponse(
      "Request validation failed",
      error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      })),
      HTTP_STATUS.BAD_REQUEST,
    );
  }

  // Database errors with a clear meaning. These also cover race conditions
  // that a "check first, then write" in a service cannot prevent.
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return errorResponse(
        "This record already exists",
        null,
        HTTP_STATUS.CONFLICT,
      );
    }

    if (error.code === "P2025") {
      return errorResponse("Resource not found", null, HTTP_STATUS.NOT_FOUND);
    }

    // P2003: it refers to something that was deleted in the meantime.
    if (error.code === "P2034" || error.code === "P2003") {
      return errorResponse(
        "The data was changed by another request. Please try again",
        null,
        HTTP_STATUS.CONFLICT,
      );
    }
  }

  // Unknown errors: log the details, but never send them to the client.
  console.error("[API ERROR]", error);

  return errorResponse(
    "Internal server error",
    null,
    HTTP_STATUS.INTERNAL_SERVER_ERROR,
  );
}
