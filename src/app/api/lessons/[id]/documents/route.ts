import {
  listDocuments,
  uploadDocument,
} from "@/modules/documents/documents.service";
import {
  MAX_DOCUMENT_BYTES,
  uploadDocumentSchema,
} from "@/modules/documents/schemas/documents.schema";
import { successResponse } from "@/server/http/api-response";
import { HTTP_STATUS } from "@/server/http/http-status";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import {
  parseForm,
  parseId,
  type IdContext,
} from "@/server/utils/parse-request";

// Room for the title and the form's own formatting around the file.
const FORM_OVERHEAD_BYTES = 64 * 1024;

export const GET = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);

  return successResponse(await listDocuments(user, id));
});

export const POST = asyncHandler(async (request, context: IdContext) => {
  const user = await requireUser(request);
  const id = await parseId(context);
  const input = await parseForm(
    request,
    uploadDocumentSchema,
    MAX_DOCUMENT_BYTES + FORM_OVERHEAD_BYTES,
  );

  return successResponse(
    await uploadDocument(user, id, input),
    "PDF uploaded",
    HTTP_STATUS.CREATED,
  );
});
