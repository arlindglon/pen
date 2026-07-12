import { db } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/api-utils";

// PUBLIC — active testimonials for Home page
export async function GET() {
  try {
    const testimonials = await db.testimonial.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });
    return apiSuccess({ testimonials });
  } catch (error) {
    console.error("[Testimonials GET]", error);
    return apiError("Server error", 500);
  }
}
