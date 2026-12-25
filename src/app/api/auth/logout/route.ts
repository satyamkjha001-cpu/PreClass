import { clearSessionCookie } from "@/server/auth/session-cookie";
import { successResponse } from "@/server/http/api-response";
import { asyncHandler } from "@/server/utils/async-handler";

export const POST = asyncHandler(async () => {
  const response = successResponse(null, "Logged out");
  clearSessionCookie(response);

  return response;
});
