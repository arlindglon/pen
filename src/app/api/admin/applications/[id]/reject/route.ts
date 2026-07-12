import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

// ============================================================
// POST /api/admin/applications/[id]/reject
// ============================================================
// Rejects a pending registration application. Bans the user
// (isBanned=true) so they cannot login. Optionally deletes the
// account entirely if `deleteAccount` is true in the body.
// ============================================================

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const deleteAccount = (body as { deleteAccount?: boolean }).deleteAccount === true;

    const log = await db.activityLog.findUnique({
      where: { id },
      select: { userId: true, action: true },
    });

    if (!log || log.action !== "PHONE_SIGNUP") {
      return apiError("Application not found", 404);
    }

    if (deleteAccount) {
      // Delete the user account entirely (cascades to their posts/comments/etc.)
      await db.user.delete({ where: { id: log.userId! } }).catch(() => {});
      return apiSuccess({ message: "আবেদন প্রত্যাখ্যাত এবং অ্যাকাউন্ট মুছে ফেলা হয়েছে।" });
    }

    // Just ban (keep record for audit)
    const updated = await db.user.update({
      where: { id: log.userId! },
      data: { isApproved: false, isBanned: true },
      select: { id: true, name: true, phone: true },
    });

    return apiSuccess({ user: updated, message: "আবেদন প্রত্যাখ্যাত হয়েছে। ইউজার লগইন করতে পারবেন না।" });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError(error.message === "UNAUTHORIZED" ? "Unauthorized" : "Forbidden", 401);
    }
    console.error("[Admin Reject Application]", error);
    return apiError("Server error", 500);
  }
}
