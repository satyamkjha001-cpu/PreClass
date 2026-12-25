import {
  deleteDocument,
  updateDocument,
} from "@/modules/documents/documents.service";
import { updateDocumentSchema } from "@/modules/documents/schemas/documents.schema";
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
  const input = await parseBody(request, updateDocumentSchema);

  return successResponse(
    await updateDocument(user, id, input),
    "Document updated",
  );
});

export const DELETE = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  await deleteDocument(user, id);

  return successResponse(null, "Document deleted");
});
