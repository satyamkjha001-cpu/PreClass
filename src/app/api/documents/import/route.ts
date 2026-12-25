import { importDocument } from "@/modules/documents/documents.service";
import { importDocumentSchema } from "@/modules/documents/schemas/documents.schema";
import { successResponse } from "@/server/http/api-response";
import { HTTP_STATUS } from "@/server/http/http-status";
import { requireUser } from "@/server/middleware/authentication";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseBody } from "@/server/utils/parse-request";

// Downloading takes a while (seconds, used by hosting services).
export const maxDuration = 120;

export const POST = asyncHandler(async (request) => {
  const user = await requireUser(request);
  const input = await parseBody(request, importDocumentSchema);

  return successResponse(
    await importDocument(user, input),
    "PDF added",
    HTTP_STATUS.CREATED,
  );
});
