import { loginSchema } from "@/modules/auth/schemas/auth.schema";
import { login } from "@/modules/auth/auth.service";
import { setSessionCookie } from "@/server/auth/session-cookie";
import { successResponse } from "@/server/http/api-response";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseBody } from "@/server/utils/parse-request";

export const POST = asyncHandler(async (request) => {
  const input = await parseBody(request, loginSchema);
  const { user, token } = await login(input);
  const response = successResponse(user, "Logged in");
  setSessionCookie(response, token);

  return response;
});
