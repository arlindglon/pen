import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET() {
  try {
    await requireStaff();

    const notifications = await db.salaryNotification.findMany({
      orderBy: { createdAt: "desc" },
    });

    return apiSuccess({ notifications });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Salary Notifications GET]", error);
    return apiError("Server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { name, address, salary } = body as {
      name?: string;
      address?: string;
      salary?: number;
    };

    if (!name || !address || salary === undefined) {
      return apiError("name, address and salary are required", 400);
    }

    const entry = await db.salaryNotification.create({
      data: {
        name: name.trim(),
        address: address.trim(),
        salary: Number(salary),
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
    console.error("[Admin Salary Notifications POST]", error);
    return apiError("Server error", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id, name, address, salary, isActive } = body as {
      id: string;
      name?: string;
      address?: string;
      salary?: number;
      isActive?: boolean;
    };

    if (!id) return apiError("id is required", 400);

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name.trim();
    if (address !== undefined) data.address = address.trim();
    if (salary !== undefined) data.salary = Number(salary);
    if (isActive !== undefined) data.isActive = isActive;

    const updated = await db.salaryNotification.update({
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
    console.error("[Admin Salary Notifications PATCH]", error);
    return apiError("Server error", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id } = body as { id: string };

    if (!id) return apiError("id is required", 400);

    await db.salaryNotification.delete({ where: { id } });

    return apiSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Salary Notifications DELETE]", error);
    return apiError("Server error", 500);
  }
}
