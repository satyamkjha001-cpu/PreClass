import type { NextRequest } from "next/server";
import { findBatchByJoinCode } from "@/modules/batches/batches.service";
import { joinClassroomSchema } from "@/modules/batches/schemas/batches.schema";
import {
  addClassroom,
  CLASSROOM_COOKIE,
  parseClassroomCookie,
  setClassroomCookie,
} from "@/server/auth/classroom-cookie";
import { successResponse } from "@/server/http/api-response";
import { asyncHandler } from "@/server/utils/async-handler";
import { parseBody } from "@/server/utils/parse-request";

function readCodes(request: NextRequest) {
  return parseClassroomCookie(request.cookies.get(CLASSROOM_COOKIE)?.value);
}

// Enter a classroom. No account needed: the code itself gives access.
export const POST = asyncHandler(async (request) => {
  const { code } = await parseBody(request, joinClassroomSchema);
  const classroom = await findBatchByJoinCode(code);
  const response = successResponse(classroom, "Classroom opened");
  setClassroomCookie(response, addClassroom(readCodes(request), code));

  return response;
});

// Remove a classroom from this device, for example on a shared computer.
export const DELETE = asyncHandler(async (request) => {
  const { code } = await parseBody(request, joinClassroomSchema);
  const response = successResponse(null, "Classroom removed");
  setClassroomCookie(
    response,
    readCodes(request).filter((other) => other !== code),
  );

  return response;
});
