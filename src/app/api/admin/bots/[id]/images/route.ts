import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { apiError, apiSuccess } from "@/lib/api-utils";

// PATCH: Update image status (mark as used/unused, or reset all usage for a source)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { getSession } = await import("@/lib/session");
    const session = await getSession();
    if (!session) throw new Error("UNAUTHORIZED");
    if (session.role !== "ADMIN" && session.role !== "MODERATOR") throw new Error("FORBIDDEN");

    const { id: botId } = await params;
    const body = await req.json();
    const { action, imageId, sourceId } = body as {
      action: "reset_one" | "reset_source" | "reset_all" | "delete_image";
      imageId?: string;
      sourceId?: string;
    };

    if (action === "reset_one" && imageId) {
      // Reset a single image's usage status
      const img = await db.bloggerImage.findFirst({
        where: { id: imageId, botUserId: botId },
      });
      if (!img) return apiError("Image not found", 404);

      await db.bloggerImage.update({
        where: { id: imageId },
        data: { usedStatus: false, usedInPost: null, usedAt: null },
      });

      return apiSuccess({ message: "Image usage reset successfully" });
    }

    if (action === "reset_source" && sourceId) {
      // Reset all images in a source
      const result = await db.bloggerImage.updateMany({
        where: { sourceId, botUserId: botId },
        data: { usedStatus: false, usedInPost: null, usedAt: null },
      });

      return apiSuccess({
        message: `Reset ${result.count} images`,
        count: result.count,
      });
    }

    if (action === "reset_all") {
      // Reset ALL images for this bot
      const result = await db.bloggerImage.updateMany({
        where: { botUserId: botId },
        data: { usedStatus: false, usedInPost: null, usedAt: null },
      });

      return apiSuccess({
        message: `Reset all ${result.count} images for this bot`,
        count: result.count,
      });
    }

    if (action === "delete_image" && imageId) {
      await db.bloggerImage.delete({
        where: { id: imageId },
      });
      return apiSuccess({ message: "Image deleted" });
    }

    return apiError("Invalid action", 400);
  } catch (error) {
    console.error("[Bot Images PATCH API]", error);
    if (error instanceof Error) {
      if (error.message === "UNAUTHORIZED") return apiError("Unauthorized", 401);
      if (error.message === "FORBIDDEN") return apiError("Forbidden", 403);
    }
    return apiError("Failed to update images", 500);
  }
}

// DELETE: Delete a blogger source and all its images
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { getSession } = await import("@/lib/session");
    const session = await getSession();
    if (!session) throw new Error("UNAUTHORIZED");
    if (session.role !== "ADMIN") throw new Error("FORBIDDEN");

    const { id: botId } = await params;
    const { searchParams } = new URL(req.url);
    const sourceId = searchParams.get("sourceId");

    if (sourceId) {
      // Delete specific source
      await db.bloggerSource.delete({
        where: { id: sourceId },
      });
      return apiSuccess({ message: "Source deleted successfully" });
    }

    return apiError("sourceId is required", 400);
  } catch (error) {
    console.error("[Bot Images DELETE API]", error);
    if (error instanceof Error) {
      if (error.message === "UNAUTHORIZED") return apiError("Unauthorized", 401);
      if (error.message === "FORBIDDEN") return apiError("Forbidden", 403);
    }
    return apiError("Failed to delete", 500);
  }
}

// GET: Get all images for a bot with usage stats
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { getSession } = await import("@/lib/session");
    const session = await getSession();
    if (!session) throw new Error("UNAUTHORIZED");
    if (session.role !== "ADMIN" && session.role !== "MODERATOR") throw new Error("FORBIDDEN");

    const { id: botId } = await params;

    const images = await db.bloggerImage.findMany({
      where: { botUserId: botId },
      include: {
        source: {
          select: { id: true, url: true, title: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return apiSuccess({
      total: images.length,
      used: images.filter((img) => img.usedStatus).length,
      available: images.filter((img) => !img.usedStatus).length,
      images: images.map((img) => ({
        id: img.id,
        imageUrl: img.imageUrl,
        altText: img.altText,
        usedStatus: img.usedStatus,
        usedInPost: img.usedInPost,
        usedAt: img.usedAt,
        source: img.source,
        createdAt: img.createdAt,
      })),
    });
  } catch (error) {
    console.error("[Bot Images GET API]", error);
    if (error instanceof Error) {
      if (error.message === "UNAUTHORIZED") return apiError("Unauthorized", 401);
      if (error.message === "FORBIDDEN") return apiError("Forbidden", 403);
    }
    return apiError("Failed to fetch images", 500);
  }
}
