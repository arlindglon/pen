import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

// ============================================================
// POST /api/admin/applications/[id]/approve
// ============================================================
// Approves a pending registration application. The `id` is the
// ActivityLog id (action=PHONE_SIGNUP). Sets the associated user's
// isApproved=true so they can login with their phone.
// ============================================================

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;

    const log = await db.activityLog.findUnique({
      where: { id },
      select: { userId: true, action: true },
    });

    if (!log || log.action !== "PHONE_SIGNUP") {
      return apiError("Application not found", 404);
    }

    const updated = await db.user.update({
      where: { id: log.userId! },
      data: { isApproved: true, isBanned: false },
      select: { id: true, name: true, phone: true, isApproved: true },
    });

    return apiSuccess({ user: updated, message: "আবেদন অনুমোদিত হয়েছে। ইউজার এখন লগইন করতে পারবেন।" });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError(error.message === "UNAUTHORIZED" ? "Unauthorized" : "Forbidden", 401);
    }
    console.error("[Admin Approve Application]", error);
    return apiError("Server error", 500);
  }
}
