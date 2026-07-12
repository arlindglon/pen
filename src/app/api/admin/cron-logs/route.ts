import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    await requireStaff();

    const { searchParams } = new URL(req.url);
    const jobName = searchParams.get("jobName") || "all";
    const status = searchParams.get("status") || "all";
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);
    const limit = Math.min(parseInt(searchParams.get("limit") || "30"), 100);

    const where = {
      AND: [
        ...(jobName !== "all" ? [{ jobName }] : []),
        ...(status !== "all" ? [{ status }] : []),
      ],
    };

    const [logs, total] = await Promise.all([
      db.cronLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          botUser: {
            select: { id: true, name: true },
          },
        },
      }),
      db.cronLog.count({ where }),
    ]);

    return apiSuccess({
      logs,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Cron Logs GET]", error);
    return apiError("Server error", 500);
  }
}
