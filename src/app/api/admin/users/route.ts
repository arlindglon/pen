import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff, requireAdmin } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    await requireStaff();

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const role = searchParams.get("role") || "all";
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    const where = {
      AND: [
        ...(role !== "all" ? [{ role }] : []),
        ...(search
          ? [
              {
                OR: [
                  { name: { contains: search } },
                  { email: { contains: search } },
                ],
              },
            ]
          : []),
      ],
    };

    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          image: true,
          phone: true,
          district: true,
          isBanned: true,
          isBot: true,
          createdAt: true,
          _count: {
            select: { posts: true },
          },
        },
      }),
      db.user.count({ where }),
    ]);

    return apiSuccess({
      users,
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
    console.error("[Admin Users GET]", error);
    return apiError("Server error", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireStaff();
    const body = await req.json();
    const { id, role, isBanned } = body as {
      id: string;
      role?: string;
      isBanned?: boolean;
    };

    if (!id) return apiError("User id is required", 400);

    // Only ADMIN can change roles
    if (role !== undefined && user.role !== "ADMIN") {
      return apiError("Only admins can change roles", 403);
    }

    const target = await db.user.findUnique({ where: { id } });
    if (!target) return apiError("User not found", 404);

    const data: { role?: string; isBanned?: boolean } = {};
    if (role !== undefined) data.role = role;
    if (isBanned !== undefined) data.isBanned = isBanned;

    const updated = await db.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        image: true,
        phone: true,
        district: true,
        isBanned: true,
        isBot: true,
        createdAt: true,
        _count: { select: { posts: true } },
      },
    });

    // Audit log
    await db.auditLog.create({
      data: {
        actorId: user.id,
        action:
          role !== undefined
            ? `ROLE_CHANGE:${target.role}->${role}`
            : `BAN_STATUS:${isBanned ? "BANNED" : "UNBANNED"}`,
        entity: "USER",
        entityId: id,
        changes: JSON.stringify({ before: { role: target.role, isBanned: target.isBanned }, after: data }),
      },
    });

    return apiSuccess(updated);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Users PATCH]", error);
    return apiError("Server error", 500);
  }
}
