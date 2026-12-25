import { openDocument } from "@/modules/documents/documents.service";
import {
  CLASSROOM_COOKIE,
  parseClassroomCookie,
} from "@/server/auth/classroom-cookie";
import { getEnv } from "@/server/config/env";
import { findSessionUser } from "@/server/middleware/authentication";
import type { Viewer } from "@/server/middleware/authorization";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseId, type IdContext } from "@/server/utils/parse-request";

// Opens the PDF for its teacher, or for a student who may see it.
export const GET = asyncHandler(async (request, context: IdContext) => {
  const id = await parseId(context);
  const teacher = await findSessionUser(
    request.cookies.get(getEnv().COOKIE_NAME)?.value,
  );
  const viewers: Viewer[] = [
    {
      role: "STUDENT",
      joinCodes: parseClassroomCookie(
        request.cookies.get(CLASSROOM_COOKIE)?.value,
      ),
    },
    ...(teacher ? [teacher] : []),
  ];
  const { bytes, fileName } = await openDocument(viewers, id);

  return new Response(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      // Encoding keeps quotes and line breaks in a name out of the header.
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(fileName.toWellFormed())}`,
      "X-Content-Type-Options": "nosniff",
      // Access can be withdrawn, so browsers must ask again every time.
      "Cache-Control": "private, no-store",
    },
  });
});
