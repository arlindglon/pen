import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET() {
  try {
    await requireStaff();

    const [
      usersByRole,
      totalPosts,
      pendingPosts,
      totalBotUsers,
      totalSalaryPaid,
      totalReports,
      pendingReports,
      recentActivity,
      recentCronLogs,
    ] = await Promise.all([
      db.user.groupBy({
        by: ["role"],
        _count: true,
      }),
      db.post.count(),
      db.post.count({ where: { status: "PENDING" } }),
      db.botUser.count(),
      db.salaryEntry.aggregate({ _sum: { salary: true } }),
      db.report.count(),
      db.report.count({ where: { status: "PENDING" } }),
      db.activityLog.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          user: {
            select: { id: true, name: true, image: true },
          },
        },
      }),
      db.cronLog.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          botUser: {
            select: { id: true, name: true },
          },
        },
      }),
    ]);

    const roleCounts: Record<string, number> = {
      ADMIN: 0,
      MODERATOR: 0,
      USER: 0,
      BOT: 0,
    };
    for (const r of usersByRole) {
      roleCounts[r.role] = r._count;
    }

    const totalUsers = Object.values(roleCounts).reduce((a, b) => a + b, 0);

    // Posts over last 7 days for the bar chart
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const recentPosts = await db.post.findMany({
      where: { createdAt: { gte: sevenDaysAgo } },
      select: { createdAt: true, status: true },
    });

    const days: { date: string; label: string; posts: number; pending: number; published: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      const key = d.toISOString().slice(0, 10);
      days.push({
        date: key,
        label: d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }),
        posts: 0,
        pending: 0,
        published: 0,
      });
      const dayBucket = days[days.length - 1];
      for (const p of recentPosts) {
        if (p.createdAt >= d && p.createdAt < next) {
          dayBucket.posts++;
          if (p.status === "PENDING") dayBucket.pending++;
          if (p.status === "PUBLISHED") dayBucket.published++;
        }
      }
    }

    return apiSuccess({
      users: roleCounts,
      totalUsers,
      totalPosts,
      pendingPosts,
      totalBotUsers,
      totalSalaryPaid: totalSalaryPaid._sum.salary || 0,
      totalReports,
      pendingReports,
      recentActivity,
      recentCronLogs,
      postsOverTime: days,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Dashboard]", error);
    return apiError("Server error", 500);
  }
}
