import { updateProfileSchema } from "@/modules/users/schemas/users.schema";
import { getProfile, updateProfile } from "@/modules/users/users.service";
import { successResponse } from "@/server/http/api-response";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseBody } from "@/server/utils/parse-request";

export const GET = asyncHandler(async (request) => {
  const user = await requireUser(request);

  return successResponse(await getProfile(user));
});

export const PATCH = asyncHandler(async (request) => {
  const user = await requireUser(request);
  const input = await parseBody(request, updateProfileSchema);

  return successResponse(await updateProfile(user, input), "Profile updated");
});
