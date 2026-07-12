import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";
import { invalidateBadWordsCache } from "@/lib/moderation";

export async function GET() {
  try {
    await requireStaff();

    const words = await db.badWord.findMany({
      orderBy: { createdAt: "desc" },
    });

    return apiSuccess({ words });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Bad Words GET]", error);
    return apiError("Server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { word, language, pattern } = body as {
      word?: string;
      language?: string;
      pattern?: string;
    };

    if (!word) return apiError("word is required", 400);

    const created = await db.badWord.create({
      data: {
        word: word.trim(),
        language: language?.trim() || "ANY",
        pattern: pattern?.trim() || null,
      },
    });

    invalidateBadWordsCache();

    return apiSuccess(created, 201);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Bad Words POST]", error);
    return apiError("Server error", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id } = body as { id: string };

    if (!id) return apiError("id is required", 400);

    await db.badWord.delete({ where: { id } });

    invalidateBadWordsCache();

    return apiSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Bad Words DELETE]", error);
    return apiError("Server error", 500);
  }
}
