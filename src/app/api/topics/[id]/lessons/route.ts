import {
  createLessonSchema,
} from "@/modules/lessons/schemas/lessons.schema";
import { createLesson, listLessons } from "@/modules/lessons/lessons.service";
import { successResponse } from "@/server/http/api-response";
import { HTTP_STATUS } from "@/server/http/http-status";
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

  return successResponse(await listLessons(user, id));
});

export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, createLessonSchema);

  return successResponse(
    await createLesson(user, id, input),
    "Lesson created",
    HTTP_STATUS.CREATED,
  );
});
