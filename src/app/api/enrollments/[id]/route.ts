import { updateEnrollmentSchema } from "@/modules/enrollments/schemas/enrollments.schema";
import {
  updateEnrollment,
} from "@/modules/enrollments/enrollments.service";
import { successResponse } from "@/server/http/api-response";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import {
  parseBody,
  parseId,
  type IdContext,
} from "@/server/utils/parse-request";

export const PATCH = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, updateEnrollmentSchema);

  return successResponse(await updateEnrollment(user, id, input), "Enrollment updated");
});
