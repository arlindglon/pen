import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET() {
  try {
    await requireStaff();

    const settings = await db.siteSetting.findMany();
    const map: Record<string, { value: string; type: string }> = {};
    for (const s of settings) {
      map[s.key] = { value: s.value, type: s.type };
    }

    return apiSuccess({ settings: map });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Settings GET]", error);
    return apiError("Server error", 500);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { key, value, type } = body as {
      key: string;
      value: string;
      type?: string;
    };

    if (!key || value === undefined) {
      return apiError("key and value are required", 400);
    }

    const updated = await db.siteSetting.upsert({
      where: { key },
      update: { value: String(value), type: type || "STRING" },
      create: { key, value: String(value), type: type || "STRING" },
    });

    return apiSuccess(updated);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Settings PUT]", error);
    return apiError("Server error", 500);
  }
}
