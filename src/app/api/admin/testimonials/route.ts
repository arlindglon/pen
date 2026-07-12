import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

// GET — list all testimonials
export async function GET() {
  try {
    await requireStaff();
    const testimonials = await db.testimonial.findMany({ orderBy: { order: "asc" } });
    return apiSuccess({ testimonials });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError("Unauthorized", 401);
    }
    console.error("[Admin Testimonials GET]", error);
    return apiError("Server error", 500);
  }
}

// POST — create
export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { name, role, district, content, rating, image, isActive } = body as {
      name?: string; role?: string; district?: string; content?: string; rating?: number; image?: string; isActive?: boolean;
    };
    if (!name?.trim()) return apiError("Name is required", 400);
    if (!content?.trim()) return apiError("Content is required", 400);

    const maxOrder = await db.testimonial.aggregate({ _max: { order: true } });
    const testimonial = await db.testimonial.create({
      data: {
        name: name.trim(),
        role: role || "",
        district: district || null,
        content: content.trim(),
        rating: rating || 5,
        image: image || null,
        isActive: isActive ?? true,
        order: (maxOrder._max.order || 0) + 1,
      },
    });
    return apiSuccess(testimonial, 201);
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError("Unauthorized", 401);
    }
    console.error("[Admin Testimonials POST]", error);
    return apiError("Server error", 500);
  }
}

// PUT — update
export async function PUT(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id, name, role, district, content, rating, image, isActive } = body as {
      id?: string; name?: string; role?: string; district?: string; content?: string; rating?: number; image?: string; isActive?: boolean;
    };
    if (!id) return apiError("id is required", 400);

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
    if (role !== undefined) updateData.role = role;
    if (district !== undefined) updateData.district = district || null;
    if (content !== undefined) updateData.content = content;
    if (rating !== undefined) updateData.rating = rating;
    if (image !== undefined) updateData.image = image || null;
    if (isActive !== undefined) updateData.isActive = isActive;

    const testimonial = await db.testimonial.update({ where: { id }, data: updateData });
    return apiSuccess(testimonial);
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError("Unauthorized", 401);
    }
    console.error("[Admin Testimonials PUT]", error);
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
    await db.testimonial.delete({ where: { id } });
    return apiSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError("Unauthorized", 401);
    }
    console.error("[Admin Testimonials DELETE]", error);
    return apiError("Server error", 500);
  }
}
