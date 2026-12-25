import { updateRevisionSchema } from "@/modules/revisions/schemas/revisions.schema";
import {
  deleteRevision,
  getRevision,
  updateRevision,
} from "@/modules/revisions/revisions.service";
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

  return successResponse(await getRevision(user, id));
});

export const PATCH = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, updateRevisionSchema);

  return successResponse(await updateRevision(user, id, input), "Revision material updated");
});

export const DELETE = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  await deleteRevision(user, id);

  return successResponse(null, "Revision material deleted");
});
