import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    await requireStaff();

    const { searchParams } = new URL(req.url);
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    const [entries, total, totalPaid] = await Promise.all([
      db.salaryEntry.findMany({
        orderBy: { date: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
      db.salaryEntry.count(),
      db.salaryEntry.aggregate({ _sum: { salary: true } }),
    ]);

    return apiSuccess({
      entries,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      totalPaid: totalPaid._sum.salary || 0,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Salary GET]", error);
    return apiError("Server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { name, address, district, salary, date } = body as {
      name?: string;
      address?: string;
      district?: string;
      salary?: number;
      date?: string;
    };

    if (!name || !address || salary === undefined) {
      return apiError("name, address and salary are required", 400);
    }

    const entry = await db.salaryEntry.create({
      data: {
        name: name.trim(),
        address: address.trim(),
        district: district?.trim() || null,
        salary: Number(salary),
        date: date ? new Date(date) : new Date(),
      },
    });

    return apiSuccess(entry, 201);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Salary POST]", error);
    return apiError("Server error", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id, name, address, district, salary, date, isActive } = body as {
      id: string;
      name?: string;
      address?: string;
      district?: string;
      salary?: number;
      date?: string;
      isActive?: boolean;
    };

    if (!id) return apiError("id is required", 400);

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name.trim();
    if (address !== undefined) data.address = address.trim();
    if (district !== undefined) data.district = district?.trim() || null;
    if (salary !== undefined) data.salary = Number(salary);
    if (date !== undefined) data.date = new Date(date);
    if (isActive !== undefined) data.isActive = isActive;

    const updated = await db.salaryEntry.update({
      where: { id },
      data,
    });

    return apiSuccess(updated);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Salary PATCH]", error);
    return apiError("Server error", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id } = body as { id: string };

    if (!id) return apiError("id is required", 400);

    await db.salaryEntry.delete({ where: { id } });

    return apiSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Salary DELETE]", error);
    return apiError("Server error", 500);
  }
}
