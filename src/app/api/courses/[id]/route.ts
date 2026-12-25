import { updateCourseSchema } from "@/modules/courses/schemas/courses.schema";
import {
  deleteCourse,
  getCourse,
  updateCourse,
} from "@/modules/courses/courses.service";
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

  return successResponse(await getCourse(user, id));
});

export const PATCH = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, updateCourseSchema);

  return successResponse(await updateCourse(user, id, input), "Course updated");
});

export const DELETE = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  await deleteCourse(user, id);

  return successResponse(null, "Course deleted");
});
