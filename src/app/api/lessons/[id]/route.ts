import { updateLessonSchema } from "@/modules/lessons/schemas/lessons.schema";
import {
  deleteLesson,
  getLesson,
  updateLesson,
} from "@/modules/lessons/lessons.service";
import { successResponse } from "@/server/http/api-response";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import {
  parseBody,
  parseId,
  type IdContext,
} from "@/server/utils/parse-request";

export const GET = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);

  return successResponse(await getLesson(user, id));
});

export const PATCH = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, updateLessonSchema);

  return successResponse(await updateLesson(user, id, input), "Lesson updated");
});

export const DELETE = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  await deleteLesson(user, id);

  return successResponse(null, "Lesson deleted");
});
