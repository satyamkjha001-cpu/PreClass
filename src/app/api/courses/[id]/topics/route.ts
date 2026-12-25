import {
  createTopicSchema,
} from "@/modules/topics/schemas/topics.schema";
import { createTopic, listTopics } from "@/modules/topics/topics.service";
import { successResponse } from "@/server/http/api-response";
import { HTTP_STATUS } from "@/server/http/http-status";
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

  return successResponse(await listTopics(user, id));
});

export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseBody(request, createTopicSchema);

  return successResponse(
    await createTopic(user, id, input),
    "Topic created",
    HTTP_STATUS.CREATED,
  );
});
