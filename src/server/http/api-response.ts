import { NextResponse } from "next/server";

type SuccessResponse<T> = {
  success: true;
  message: string;
  data: T;
};

type ErrorResponse = {
  success: false;
  message: string;
  errors: unknown;
};

export function successResponse<T>(
  data: T,
  message = "Request completed successfully",
  status = 200,
) {
  const body: SuccessResponse<T> = {
    success: true,
    message,
    data,
  };

  return NextResponse.json(body, { status });
}

export function errorResponse(
  message: string,
  errors: unknown = null,
  status = 500,
) {
  const body: ErrorResponse = {
    success: false,
    message,
    errors,
  };

  return NextResponse.json(body, { status });
}
