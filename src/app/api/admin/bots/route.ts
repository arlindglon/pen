import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET() {
  try {
    await requireStaff();

    const bots = await db.botUser.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { botPosts: true, bloggerSources: true, cronLogs: true },
        },
      },
    });

    return apiSuccess({ bots });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Bots GET]", error);
    return apiError("Server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { name, image, address, district, salary, salaryDate, bio, geminiPrompt } = body as {
      name?: string;
      image?: string;
      address?: string;
      district?: string;
      salary?: number;
      salaryDate?: string | null;
      bio?: string;
      geminiPrompt?: string;
    };

    if (!name) return apiError("name is required", 400);

    const bot = await db.botUser.create({
      data: {
        name: name.trim(),
        image: image?.trim() || null,
        address: address?.trim() || null,
        district: district?.trim() || null,
        salary: salary !== undefined ? Number(salary) : 0,
        salaryDate: salaryDate ? new Date(salaryDate) : null,
        bio: bio?.trim() || null,
        geminiPrompt: geminiPrompt?.trim() || "",
      },
    });

    return apiSuccess(bot, 201);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Bots POST]", error);
    return apiError("Server error", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id, name, image, address, district, salary, salaryDate, bio, geminiPrompt, isActive } = body as {
      id: string;
      name?: string;
      image?: string;
      address?: string;
      district?: string;
      salary?: number;
      salaryDate?: string | null;
      bio?: string;
      geminiPrompt?: string;
      isActive?: boolean;
    };

    if (!id) return apiError("id is required", 400);

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name.trim();
    if (image !== undefined) data.image = image?.trim() || null;
    if (address !== undefined) data.address = address?.trim() || null;
    if (district !== undefined) data.district = district?.trim() || null;
    if (salary !== undefined) data.salary = Number(salary);
    if (salaryDate !== undefined) data.salaryDate = salaryDate ? new Date(salaryDate) : null;
    if (bio !== undefined) data.bio = bio?.trim() || null;
    if (geminiPrompt !== undefined) data.geminiPrompt = geminiPrompt;
    if (isActive !== undefined) data.isActive = isActive;

    const updated = await db.botUser.update({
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
    console.error("[Admin Bots PATCH]", error);
    return apiError("Server error", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id } = body as { id: string };

    if (!id) return apiError("id is required", 400);

    await db.botUser.delete({ where: { id } });

    return apiSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Bots DELETE]", error);
    return apiError("Server error", 500);
  }
}
