import { suggestPrerequisites } from "@/modules/suggestions/suggestions.service";
import { successResponse } from "@/server/http/api-response";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseId, type IdContext } from "@/server/utils/parse-request";

// Reading a long PDF takes the AI a while (seconds, used by hosting services).
export const maxDuration = 300;

export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);

  return successResponse(
    await suggestPrerequisites(user, id),
    "Suggestions ready for review",
  );
});
