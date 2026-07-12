import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";
import { DEFAULT_CONTACT_METHODS } from "@/app/api/contact-methods/route";

export async function GET() {
  try {
    await requireStaff();

    // Return existing methods (do NOT re-seed deleted ones)
    const methods = await db.contactMethod.findMany({
      orderBy: { order: "asc" },
    });

    return apiSuccess({ methods });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError(error.message === "UNAUTHORIZED" ? "Unauthorized" : "Forbidden", error.message === "UNAUTHORIZED" ? 401 : 403);
    }
    console.error("[Admin Contact Methods GET]", error);
    return apiError("Server error", 500);
  }
}

// Create or update a contact method
export async function PUT(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id, type, label, value, href, icon, isActive } = body as {
      id?: string;
      type: string;
      label?: string;
      value?: string;
      href?: string;
      icon?: string;
      isActive?: boolean;
    };

    // For updates (id provided), type is NOT required — only send fields
    // that are actually provided. For creates (no id), type IS required.
    if (!id && !type) {
      return apiError("type is required", 400);
    }

    let result;
    if (id) {
      // Update existing — only update the fields provided in the body
      const updateData: Record<string, unknown> = {};
      if (type !== undefined) updateData.type = type;
      if (label !== undefined) updateData.label = label;
      if (value !== undefined) updateData.value = value;
      if (href !== undefined) updateData.href = href;
      if (icon !== undefined) updateData.icon = icon;
      if (isActive !== undefined) updateData.isActive = isActive;

      result = await db.contactMethod.update({
        where: { id },
        data: updateData,
      });
    } else {
      // Check if type already exists
      const existing = await db.contactMethod.findUnique({ where: { type } });
      if (existing) {
        return apiError("A contact method with this type already exists", 400);
      }
      const maxOrder = await db.contactMethod.aggregate({ _max: { order: true } });
      result = await db.contactMethod.create({
        data: {
          type,
          label: label || type,
          value: value || "",
          href: href || "",
          icon: icon || "MessageCircle",
          isActive: isActive ?? true,
          order: (maxOrder._max.order || 0) + 1,
        },
      });
    }

    return apiSuccess(result);
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError(error.message === "UNAUTHORIZED" ? "Unauthorized" : "Forbidden", error.message === "UNAUTHORIZED" ? 401 : 403);
    }
    console.error("[Admin Contact Methods PUT]", error);
    return apiError("Server error", 500);
  }
}

// Reorder — body: { orderedIds: string[] }
export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { orderedIds } = body as { orderedIds: string[] };

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return apiError("orderedIds array is required", 400);
    }

    await db.$transaction(
      orderedIds.map((id, index) =>
        db.contactMethod.update({
          where: { id },
          data: { order: index + 1 },
        })
      )
    );

    const methods = await db.contactMethod.findMany({
      orderBy: { order: "asc" },
    });

    return apiSuccess({ methods });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError(error.message === "UNAUTHORIZED" ? "Unauthorized" : "Forbidden", error.message === "UNAUTHORIZED" ? 401 : 403);
    }
    console.error("[Admin Contact Methods POST]", error);
    return apiError("Server error", 500);
  }
}

// Delete — body: { id }
export async function DELETE(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id } = body as { id: string };

    if (!id) {
      return apiError("id is required", 400);
    }

    await db.contactMethod.delete({ where: { id } });

    return apiSuccess({ success: true });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError(error.message === "UNAUTHORIZED" ? "Unauthorized" : "Forbidden", error.message === "UNAUTHORIZED" ? 401 : 403);
    }
    console.error("[Admin Contact Methods DELETE]", error);
    return apiError("Server error", 500);
  }
}
