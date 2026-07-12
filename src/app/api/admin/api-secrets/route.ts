import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";
import { generateSecretString, API_TYPES } from "@/lib/api-secrets";

// ============================================================
// Admin API Secrets — List + Create
// ============================================================
// GET  — admin + moderator: list all ApiSecret records
// POST — admin only: create a new ApiSecret
// ============================================================

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return apiError("Unauthorized", 401);
    if (session.role !== "ADMIN" && session.role !== "MODERATOR") {
      return apiError("Forbidden", 403);
    }

    const secrets = await db.apiSecret.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    return apiSuccess({ secrets, apiTypes: API_TYPES });
  } catch (error) {
    console.error("[Admin API Secrets GET]", error);
    return apiError("Server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return apiError("Unauthorized", 401);
    if (session.role !== "ADMIN") return apiError("Forbidden", 403);

    const body = await req.json();
    const {
      name,
      apiType,
      customSecret,
      expiresAt,
      unlimited,
    } = body as {
      name?: string;
      apiType?: string;
      customSecret?: string;
      expiresAt?: string;
      unlimited?: boolean;
    };

    if (!name || !name.trim()) return apiError("name is required", 400);
    if (!apiType || !API_TYPES.includes(apiType as never)) {
      return apiError(
        `apiType must be one of: ${API_TYPES.join(", ")}`,
        400
      );
    }

    // Determine the secret value: admin-supplied custom, or generated
    const secretValue =
      customSecret && customSecret.trim().length >= 8
        ? customSecret.trim()
        : generateSecretString();

    // Check uniqueness
    const existing = await db.apiSecret.findUnique({
      where: { secret: secretValue },
    });
    if (existing) {
      return apiError("Secret already exists. Try another.", 409);
    }

    const created = await db.apiSecret.create({
      data: {
        name: name.trim(),
        secret: secretValue,
        apiType,
        createdById: session.id,
        expiresAt: unlimited
          ? null
          : expiresAt
            ? new Date(expiresAt)
            : null,
      },
    });

    return apiSuccess(created, 201);
  } catch (error) {
    console.error("[Admin API Secrets POST]", error);
    return apiError("Server error", 500);
  }
}
