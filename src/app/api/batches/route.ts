import {
  createBatchSchema,
  listBatchesSchema,
} from "@/modules/batches/schemas/batches.schema";
import { createBatch, listBatches } from "@/modules/batches/batches.service";
import { successResponse } from "@/server/http/api-response";
import { HTTP_STATUS } from "@/server/http/http-status";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import {
  parseBody,
  parseQuery,
} from "@/server/utils/parse-request";

export const GET = asyncHandler(async (request) => {
  const user = await requireUser(request);
  const query = parseQuery(request, listBatchesSchema);

  return successResponse(await listBatches(user, query));
});

export const POST = asyncHandler(async (request) => {
  const user = await requireUser(request);
  const input = await parseBody(request, createBatchSchema);

  return successResponse(
    await createBatch(user, input),
    "Batch created",
    HTTP_STATUS.CREATED,
  );
});
