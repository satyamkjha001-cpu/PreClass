import { askQuestion } from "@/modules/questions/questions.service";
import { askQuestionSchema } from "@/modules/questions/schemas/questions.schema";
import {
  CLASSROOM_COOKIE,
  parseClassroomCookie,
} from "@/server/auth/classroom-cookie";
import { successResponse } from "@/server/http/api-response";
import { asyncHandler } from "@/server/utils/async-handler";
import {
  parseBody,
  parseId,
  type IdContext,
} from "@/server/utils/parse-request";

// The AI needs a while for a new question (seconds, used by hosting services).
export const maxDuration = 300;

// For students, who are recognised by the classroom codes they entered.
export const POST = asyncHandler(async (request, context: IdContext) => {
  const joinCodes = parseClassroomCookie(
    request.cookies.get(CLASSROOM_COOKIE)?.value,
  );
  const id = await parseId(context);
  const input = await parseBody(request, askQuestionSchema);

  return successResponse(
    await askQuestion({ role: "STUDENT", joinCodes }, id, input),
  );
});
