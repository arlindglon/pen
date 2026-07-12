import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

// ============================================================
// User Notifications API
// ============================================================
// GET  /api/notifications
//   Returns the current user's recent notifications + unread count.
//   Query params:
//     ?limit=20  (default 20, max 50)
//     ?since=<iso>  (optional — only return notifications created after this)
//
// PATCH /api/notifications
//   Body: { action: "mark_all_read" } | { ids: string[] } | {}
//   Marks the user's notifications as read. With no body / "mark_all_read"
//   it marks ALL of the user's unread notifications as read.
//   Returns { updated: <count> }.
// ============================================================

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth();
    const { searchParams } = new URL(req.url);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || "20")));
    const since = searchParams.get("since");

    const where = {
      userId: user.id,
      ...(since ? { createdAt: { gt: new Date(since) } } : {}),
    };

    const [notifications, unreadCount] = await Promise.all([
      db.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
      db.notification.count({
        where: { userId: user.id, isRead: false },
      }),
    ]);

    return apiSuccess({
      notifications: notifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        link: n.link,
        isRead: n.isRead,
        createdAt: n.createdAt.toISOString(),
      })),
      unreadCount,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    console.error("[Notifications GET]", error);
    return apiError("Server error", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json().catch(() => ({}));
    const { action, ids } = body as {
      action?: string;
      ids?: string[];
    };

    let updated = 0;

    if (Array.isArray(ids) && ids.length > 0) {
      const result = await db.notification.updateMany({
        where: {
          userId: user.id,
          id: { in: ids },
          isRead: false,
        },
        data: { isRead: true },
      });
      updated = result.count;
    } else {
      // Default: mark ALL unread notifications as read
      const result = await db.notification.updateMany({
        where: {
          userId: user.id,
          isRead: false,
        },
        data: { isRead: true },
      });
      updated = result.count;
    }

    return apiSuccess({ updated, action: action || "mark_all_read" });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    console.error("[Notifications PATCH]", error);
    return apiError("Server error", 500);
  }
}
