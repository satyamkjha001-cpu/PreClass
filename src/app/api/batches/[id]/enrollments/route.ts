import {
  createEnrollmentSchema,
  listEnrollmentsSchema,
} from "@/modules/enrollments/schemas/enrollments.schema";
import { enrollStudent, listEnrollments } from "@/modules/enrollments/enrollments.service";
import { successResponse } from "@/server/http/api-response";
import { HTTP_STATUS } from "@/server/http/http-status";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import {
  parseBody,
  parseId,
  parseQuery,
  type IdContext,
} from "@/server/utils/parse-request";

export const GET = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const query = parseQuery(request, listEnrollmentsSchema);

  return successResponse(await listEnrollments(user, id, query));
});

export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, createEnrollmentSchema);

  return successResponse(
    await enrollStudent(user, id, input),
    "Student enrolled",
    HTTP_STATUS.CREATED,
  );
});
