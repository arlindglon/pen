import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";
import { DEFAULT_HOME_SECTIONS } from "@/app/api/home-sections/route";

export async function GET() {
  try {
    await requireStaff();

    // Seed any missing sections
    for (const s of DEFAULT_HOME_SECTIONS) {
      await db.homeSection.upsert({
        where: { sectionKey: s.sectionKey },
        update: {},
        create: s,
      });
    }

    const sections = await db.homeSection.findMany({
      orderBy: { order: "asc" },
    });

    return apiSuccess({ sections });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError(error.message === "UNAUTHORIZED" ? "Unauthorized" : "Forbidden", error.message === "UNAUTHORIZED" ? 401 : 403);
    }
    console.error("[Admin Home Sections GET]", error);
    return apiError("Server error", 500);
  }
}

// Update a single section (badgeText, title, subtitle, isActive)
export async function PUT(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id, badgeText, title, subtitle, isActive } = body as {
      id: string;
      badgeText?: string;
      title?: string;
      subtitle?: string;
      isActive?: boolean;
    };

    if (!id) {
      return apiError("id is required", 400);
    }

    const existing = await db.homeSection.findUnique({ where: { id } });
    if (!existing) {
      return apiError("Section not found", 404);
    }

    const updated = await db.homeSection.update({
      where: { id },
      data: {
        ...(badgeText !== undefined ? { badgeText } : {}),
        ...(title !== undefined ? { title } : {}),
        ...(subtitle !== undefined ? { subtitle } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });

    return apiSuccess(updated);
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError(error.message === "UNAUTHORIZED" ? "Unauthorized" : "Forbidden", error.message === "UNAUTHORIZED" ? 401 : 403);
    }
    console.error("[Admin Home Sections PUT]", error);
    return apiError("Server error", 500);
  }
}

// Reorder sections — body: { orderedIds: string[] }
export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { orderedIds } = body as { orderedIds: string[] };

    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return apiError("orderedIds array is required", 400);
    }

    // Update each section's order in a sequential transaction
    await db.$transaction(
      orderedIds.map((id, index) =>
        db.homeSection.update({
          where: { id },
          data: { order: index + 1 },
        })
      )
    );

    const sections = await db.homeSection.findMany({
      orderBy: { order: "asc" },
    });

    return apiSuccess({ sections });
  } catch (error) {
    if (error instanceof Error && (error.message === "UNAUTHORIZED" || error.message === "FORBIDDEN")) {
      return apiError(error.message === "UNAUTHORIZED" ? "Unauthorized" : "Forbidden", error.message === "UNAUTHORIZED" ? 401 : 403);
    }
    console.error("[Admin Home Sections POST]", error);
    return apiError("Server error", 500);
  }
}
