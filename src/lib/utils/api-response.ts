import { NextResponse } from "next/server";
import { ZodError } from "zod";
import crypto from "node:crypto";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 400,
    code = "BAD_REQUEST",
    details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function ok<T>(data: T, status = 200, requestId?: string) {
  return NextResponse.json(
    {
      success: true,
      data,
      requestId: requestId ?? crypto.randomUUID(),
    },
    { status }
  );
}

export function fail(
  message: string,
  status = 400,
  code = "ERROR",
  details?: unknown,
  requestId?: string
) {
  return NextResponse.json(
    {
      success: false,
      error: {
        code,
        message,
        details,
      },
      requestId: requestId ?? crypto.randomUUID(),
    },
    { status }
  );
}

export function handleApiError(error: unknown, requestId?: string) {
  const reqId = requestId ?? crypto.randomUUID();

  if (error instanceof AppError) {
    return fail(error.message, error.statusCode, error.code, error.details, reqId);
  }

  if (error instanceof ZodError) {
    return fail(
      "Validation failed",
      422,
      "VALIDATION_ERROR",
      error.flatten(),
      reqId
    );
  }

  console.error(`[API_ERROR][${reqId}]`, error);
  return fail(
    "An unexpected server error occurred",
    500,
    "INTERNAL_SERVER_ERROR",
    undefined,
    reqId
  );
}
