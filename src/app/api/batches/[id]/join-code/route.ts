import { regenerateJoinCode } from "@/modules/batches/batches.service";
import { successResponse } from "@/server/http/api-response";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseId, type IdContext } from "@/server/utils/parse-request";

// Replaces the classroom code, which also cancels the old one.
export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);

  return successResponse(
    await regenerateJoinCode(user, id),
    "Classroom code replaced",
  );
});
