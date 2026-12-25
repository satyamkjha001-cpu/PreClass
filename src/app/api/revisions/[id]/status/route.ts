import { changeRevisionStatusSchema } from "@/modules/revisions/schemas/revisions.schema";
import { changeRevisionStatus } from "@/modules/revisions/revisions.service";
import { successResponse } from "@/server/http/api-response";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import {
  parseBody,
  parseId,
  type IdContext,
} from "@/server/utils/parse-request";

// Review, approve, reject, publish and unpublish all go through here.
export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, changeRevisionStatusSchema);

  return successResponse(
    await changeRevisionStatus(user, id, input),
    "Revision status updated",
  );
});
