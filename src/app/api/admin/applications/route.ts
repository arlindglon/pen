import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

// ============================================================
// Admin Applications — GET
// ============================================================
// Returns all PHONE_SIGNUP activity logs (= registration applications
// submitted via the How It Works application form), newest first,
// joined with the user record so the admin can see the full
// application: name, phone, address, photos, transactionId,
// payment screenshot, and the user's current account status.
// ============================================================

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get("limit") || "100"), 500);

    const logs = await db.activityLog.findMany({
      where: { action: "PHONE_SIGNUP" },
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            image: true,
            isBanned: true,
            isApproved: true,
            district: true,
            address: true,
            bio: true,
            createdAt: true,
          },
        },
      },
    });

    // Parse the JSON metadata for each application
    const applications = logs.map((log) => {
      let details: Record<string, string> = {};
      try {
        if (log.metadata) {
          // Try JSON first (new format)
          if (log.metadata.startsWith("{")) {
            details = JSON.parse(log.metadata);
          } else {
            // Old format: "phone=...; district=...; trxId=..."
            details = { raw: log.metadata };
          }
        }
      } catch {
        details = { raw: log.metadata || "" };
      }
      return {
        id: log.id,
        createdAt: log.createdAt,
        userId: log.userId,
        user: log.user,
        details,
      };
    });

    return apiSuccess({ applications, total: applications.length });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Applications GET]", error);
    return apiError("Server error", 500);
  }
}
