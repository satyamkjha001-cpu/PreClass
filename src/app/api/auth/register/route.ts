import { registerSchema } from "@/modules/auth/schemas/auth.schema";
import { register } from "@/modules/auth/auth.service";
import { setSessionCookie } from "@/server/auth/session-cookie";
import { successResponse } from "@/server/http/api-response";
import { HTTP_STATUS } from "@/server/http/http-status";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseBody } from "@/server/utils/parse-request";

export const POST = asyncHandler(async (request) => {
  const input = await parseBody(request, registerSchema);
  const { user, token } = await register(input);
  const response = successResponse(
    user,
    "Account created",
    HTTP_STATUS.CREATED,
  );
  setSessionCookie(response, token);

  return response;
});
