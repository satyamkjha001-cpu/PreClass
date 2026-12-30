import { updateSummarySchema } from "@/modules/documents/schemas/documents.schema";
import {
  updateSummary,
  writeSummary,
} from "@/modules/documents/summaries.service";
import { successResponse } from "@/server/http/api-response";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import {
  parseBody,
  parseId,
  type IdContext,
} from "@/server/utils/parse-request";

// Reading a long PDF takes the AI a while (seconds, used by hosting services).
export const maxDuration = 300;

export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  await writeSummary(user, id);

  return successResponse(null, "Summary ready for review");
});

export const PATCH = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  await updateSummary(user, id, await parseBody(request, updateSummarySchema));

  return successResponse(null, "Summary saved");
});
