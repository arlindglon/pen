import { NextResponse } from "next/server";

export function apiError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export function apiSuccess(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function handleAuthError() {
  return apiError("Unauthorized. Please sign in.", 401);
}

export function handleForbiddenError() {
  return apiError("Forbidden. You don't have permission.", 403);
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "An unexpected error occurred";
}
