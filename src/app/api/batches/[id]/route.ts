import { updateBatchSchema } from "@/modules/batches/schemas/batches.schema";
import {
  getBatch,
  updateBatch,
} from "@/modules/batches/batches.service";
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

  return successResponse(await getBatch(user, id));
});

export const PATCH = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, updateBatchSchema);

  return successResponse(await updateBatch(user, id, input), "Batch updated");
});
