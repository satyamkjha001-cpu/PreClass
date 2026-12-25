import { decideSuggestionSchema } from "@/modules/suggestions/schemas/suggestions.schema";
import { decideSuggestion } from "@/modules/suggestions/suggestions.service";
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
  const input = await parseBody(request, decideSuggestionSchema);
  await decideSuggestion(user, id, input);

  return successResponse(null, "Suggestion saved");
});
