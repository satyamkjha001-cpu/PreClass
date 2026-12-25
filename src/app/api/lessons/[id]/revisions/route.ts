import {
  createRevisionSchema,
} from "@/modules/revisions/schemas/revisions.schema";
import { createRevision, listRevisions } from "@/modules/revisions/revisions.service";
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

  return successResponse(await listRevisions(user, id));
});

export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, createRevisionSchema);

  return successResponse(
    await createRevision(user, id, input),
    "Revision material created",
    HTTP_STATUS.CREATED,
  );
});
