import {
  prerequisiteParamsSchema,
  setPrerequisiteSchema,
} from "@/modules/topics/schemas/topics.schema";
import {
  removePrerequisite,
  setPrerequisite,
} from "@/modules/topics/topics.service";
import { successResponse } from "@/server/http/api-response";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseBody } from "@/server/utils/parse-request";

type PrerequisiteContext = {
  params: Promise<{ id: string; prerequisiteId: string }>;
};

// PUT creates the link or replaces it, so repeating a request is safe.
export const PUT = asyncHandler(
  async (request, context: PrerequisiteContext) => {
    const user = await requireUser(request);
    const params = prerequisiteParamsSchema.parse(await context.params);
    const input = await parseBody(request, setPrerequisiteSchema);

    return successResponse(
      await setPrerequisite(user, params.id, params.prerequisiteId, input),
      "Prerequisite saved",
    );
  },
);

export const DELETE = asyncHandler(
  async (request, context: PrerequisiteContext) => {
    const user = await requireUser(request);
    const params = prerequisiteParamsSchema.parse(await context.params);
    await removePrerequisite(user, params.id, params.prerequisiteId);

    return successResponse(null, "Prerequisite removed");
  },
);
