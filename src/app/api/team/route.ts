import { db } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/api-utils";

// PUBLIC — active team members for About page
export async function GET() {
  try {
    const members = await db.teamMember.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });
    return apiSuccess({ members });
  } catch (error) {
    console.error("[Team GET]", error);
    return apiError("Server error", 500);
  }
}
