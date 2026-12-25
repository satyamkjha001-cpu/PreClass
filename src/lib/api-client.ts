/** Calls our own API from the browser. */

type FieldError = { field: string; message: string };

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly fieldErrors: FieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Returns the response data, or throws an ApiError with a readable message. */
export async function apiRequest<T>(
  path: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body?: unknown,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, {
      method,
      // For a FormData upload the browser sets the content type by itself.
      ...(body instanceof FormData
        ? { body }
        : {
            headers: { "Content-Type": "application/json" },
            body: body === undefined ? undefined : JSON.stringify(body),
          }),
    });
  } catch {
    throw new ApiError("Could not reach the server. Check your connection");
  }

  const result = await response.json().catch(() => null);

  if (!response.ok || !result?.success) {
    throw new ApiError(
      result?.message ?? "Something went wrong. Please try again",
      Array.isArray(result?.errors) ? result.errors : [],
    );
  }

  return result.data;
}

/** Turns any thrown value into text that is safe to show. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return "Something went wrong. Please try again";
  }

  const details = error.fieldErrors.map(({ message }) => message).join(". ");

  return details || error.message;
}
