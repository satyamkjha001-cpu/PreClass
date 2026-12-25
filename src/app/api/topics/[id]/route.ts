import { updateTopicSchema } from "@/modules/topics/schemas/topics.schema";
import {
  deleteTopic,
  getTopic,
  updateTopic,
} from "@/modules/topics/topics.service";
import { successResponse } from "@/server/http/api-response";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import {
  parseBody,
  parseId,
  type IdContext,
} from "@/server/utils/parse-request";

export const GET = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);

  return successResponse(await getTopic(user, id));
});

export const PATCH = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, updateTopicSchema);

  return successResponse(await updateTopic(user, id, input), "Topic updated");
});

export const DELETE = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  await deleteTopic(user, id);

  return successResponse(null, "Topic deleted");
});
