import {
  deleteQuestion,
  updateQuestion,
} from "@/modules/questions/questions.service";
import { updateQuestionSchema } from "@/modules/questions/schemas/questions.schema";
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
  await updateQuestion(user, id, await parseBody(request, updateQuestionSchema));

  return successResponse(null, "Answer saved");
});

export const DELETE = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  await deleteQuestion(user, id);

  return successResponse(null, "Question deleted");
});
