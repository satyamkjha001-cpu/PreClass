import "server-only";

import type { NextRequest } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { handleApiError } from "@/server/errors/error-handler";

/**
 * Wraps a route handler so every thrown error becomes a consistent JSON
 * response. Route files can then stay free of try/catch blocks.
 */
export function asyncHandler<Context>(
  handler: (request: NextRequest, context: Context) => Promise<Response>,
) {
  return async (request: NextRequest, context: Context): Promise<Response> => {
    try {
      return await handler(request, context);
    } catch (error) {
      // Next.js uses thrown errors internally; let those pass through.
      unstable_rethrow(error);

      return handleApiError(error);
    }
  };
}
