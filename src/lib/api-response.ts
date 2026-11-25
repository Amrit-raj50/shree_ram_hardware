import { NextResponse } from "next/server";
import { z, type ZodError } from "zod";

export interface ApiErrorBody {
  ok: false;
  error: string;
  fieldErrors?: Record<string, string[] | undefined>;
}

export interface ApiSuccessBody<T> {
  ok: true;
  data: T;
}

export function jsonOk<T>(data: T, status = 200): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json({ ok: true, data }, { status });
}

export function jsonError(
  error: string,
  status = 400,
  fieldErrors?: Record<string, string[] | undefined>,
  headers?: HeadersInit
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    fieldErrors ? { ok: false, error, fieldErrors } : { ok: false, error },
    { status, headers }
  );
}

export function validationErrorResponse(
  zodError: ZodError
): NextResponse<ApiErrorBody> {
  const flattened = z.flattenError(zodError);
  return jsonError(
    "Please check the highlighted fields and try again.",
    400,
    flattened.fieldErrors
  );
}

export function logServerError(context: string, err: unknown): void {
  const safeMessage =
    err instanceof Error ? `${err.name}: ${err.message}` : "Unknown error";
  console.error(`[${context}] ${safeMessage}`);
}
