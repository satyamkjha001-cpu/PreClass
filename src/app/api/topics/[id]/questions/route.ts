import { addStarterQuestions } from "@/modules/questions/questions.service";
import { successResponse } from "@/server/http/api-response";
import { HTTP_STATUS } from "@/server/http/http-status";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseId, type IdContext } from "@/server/utils/parse-request";

// Writing takes the AI a while (seconds, used by hosting services).
export const maxDuration = 300;

export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);

  return successResponse(
    await addStarterQuestions(user, id),
    "Common questions added",
    HTTP_STATUS.CREATED,
  );
});
