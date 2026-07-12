import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

// ============================================================
// Admin API Secrets — single-record operations
// ============================================================
// PATCH  — toggle active/inactive (admin + moderator)
// DELETE — delete secret (admin only)
// ============================================================

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return apiError("Unauthorized", 401);
    if (session.role !== "ADMIN" && session.role !== "MODERATOR") {
      return apiError("Forbidden", 403);
    }

    const { id } = await params;
    if (!id) return apiError("id is required", 400);

    const body = await req.json().catch(() => ({}));
    const { isActive } = body as { isActive?: boolean };

    const existing = await db.apiSecret.findUnique({ where: { id } });
    if (!existing) return apiError("Secret not found", 404);

    // Toggle: if isActive explicitly provided, use it; otherwise flip current
    const nextActive =
      typeof isActive === "boolean" ? isActive : !existing.isActive;

    const updated = await db.apiSecret.update({
      where: { id },
      data: { isActive: nextActive },
    });

    return apiSuccess(updated);
  } catch (error) {
    console.error("[Admin API Secrets PATCH]", error);
    return apiError("Server error", 500);
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return apiError("Unauthorized", 401);
    if (session.role !== "ADMIN") return apiError("Forbidden", 403);

    const { id } = await params;
    if (!id) return apiError("id is required", 400);

    const existing = await db.apiSecret.findUnique({ where: { id } });
    if (!existing) return apiError("Secret not found", 404);

    await db.apiSecret.delete({ where: { id } });

    return apiSuccess({ deleted: true });
  } catch (error) {
    console.error("[Admin API Secrets DELETE]", error);
    return apiError("Server error", 500);
  }
}
