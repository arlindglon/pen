import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

// GET — list all team members
export async function GET() {
  try {
    await requireStaff();
    const members = await db.teamMember.findMany({ orderBy: { order: "asc" } });
    return apiSuccess({ members });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError("Unauthorized", 401);
    }
    console.error("[Admin Team GET]", error);
    return apiError("Server error", 500);
  }
}

// POST — create
export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { name, role, bio, image, isActive } = body as { name?: string; role?: string; bio?: string; image?: string; isActive?: boolean };
    if (!name?.trim()) return apiError("Name is required", 400);
    if (!role?.trim()) return apiError("Role is required", 400);

    const maxOrder = await db.teamMember.aggregate({ _max: { order: true } });
    const member = await db.teamMember.create({
      data: {
        name: name.trim(),
        role: role.trim(),
        bio: bio || "",
        image: image || null,
        isActive: isActive ?? true,
        order: (maxOrder._max.order || 0) + 1,
      },
    });
    return apiSuccess(member, 201);
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError("Unauthorized", 401);
    }
    console.error("[Admin Team POST]", error);
    return apiError("Server error", 500);
  }
}

// PUT — update
export async function PUT(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id, name, role, bio, image, isActive } = body as { id?: string; name?: string; role?: string; bio?: string; image?: string; isActive?: boolean };
    if (!id) return apiError("id is required", 400);

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
    if (role !== undefined) updateData.role = role;
    if (bio !== undefined) updateData.bio = bio;
    if (image !== undefined) updateData.image = image || null;
    if (isActive !== undefined) updateData.isActive = isActive;

    const member = await db.teamMember.update({ where: { id }, data: updateData });
    return apiSuccess(member);
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError("Unauthorized", 401);
    }
    console.error("[Admin Team PUT]", error);
    return apiError("Server error", 500);
  }
}

// DELETE
export async function DELETE(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id } = body as { id?: string };
    if (!id) return apiError("id is required", 400);
    await db.teamMember.delete({ where: { id } });
    return apiSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError("Unauthorized", 401);
    }
    console.error("[Admin Team DELETE]", error);
    return apiError("Server error", 500);
  }
}
