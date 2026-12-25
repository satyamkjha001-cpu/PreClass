import { AppError } from "@/server/errors/app-error";
import { HTTP_STATUS } from "@/server/http/http-status";

/** Messages that are safe to show to a teacher. Details go to the log. */
export const aiErrors = {
  notConnected: () =>
    new AppError(
      "The AI is not connected. Check AI_API_KEY in the server's .env file",
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      "AI_NOT_CONNECTED",
    ),
  modelNotFound: () =>
    new AppError(
      "The AI model was not found. Check AI_MODEL in the server's .env file",
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      "AI_MODEL_NOT_FOUND",
    ),
  busy: () =>
    new AppError(
      "The AI is busy or its usage limit is reached. Please try again later",
      HTTP_STATUS.TOO_MANY_REQUESTS,
      "AI_BUSY",
    ),
  noAnswer: () =>
    new AppError(
      "The AI could not finish. Please try again later",
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      "AI_NO_ANSWER",
    ),
  failed: () =>
    new AppError(
      "The AI could not answer. Please try again later",
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      "AI_FAILED",
    ),
};

/** Turns the AI service's HTTP status into one of the errors above. */
export function aiErrorForStatus(status: number | undefined) {
  switch (status) {
    case 401:
    case 403:
      return aiErrors.notConnected();
    case 404:
      return aiErrors.modelNotFound();
    case 429:
      return aiErrors.busy();
    default:
      return aiErrors.failed();
  }
}
