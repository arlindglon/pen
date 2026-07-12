import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";
import { extractYouTubeId, getYouTubeThumbnail } from "@/lib/format";

export async function GET() {
  try {
    await requireStaff();

    const videos = await db.youtubeVideo.findMany({
      orderBy: { createdAt: "desc" },
    });

    return apiSuccess({ videos });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Videos GET]", error);
    return apiError("Server error", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { url, title, category, description } = body as {
      url?: string;
      title?: string;
      category?: string;
      description?: string;
    };

    if (!url) return apiError("url is required", 400);

    const videoId = extractYouTubeId(url);
    if (!videoId) return apiError("Invalid YouTube URL", 400);

    const thumbnail = getYouTubeThumbnail(videoId);

    const video = await db.youtubeVideo.create({
      data: {
        url: url.trim(),
        videoId,
        title: (title || `Video ${videoId}`).trim(),
        description: description?.trim() || null,
        thumbnail,
        category: category?.trim() || null,
      },
    });

    return apiSuccess(video, 201);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Videos POST]", error);
    return apiError("Server error", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id, url, title, category, description, isActive } = body as {
      id: string;
      url?: string;
      title?: string;
      category?: string;
      description?: string;
      isActive?: boolean;
    };

    if (!id) return apiError("id is required", 400);

    const data: Record<string, unknown> = {};
    if (url !== undefined) {
      const videoId = extractYouTubeId(url);
      if (!videoId) return apiError("Invalid YouTube URL", 400);
      data.url = url.trim();
      data.videoId = videoId;
      data.thumbnail = getYouTubeThumbnail(videoId);
    }
    if (title !== undefined) data.title = title.trim();
    if (category !== undefined) data.category = category?.trim() || null;
    if (description !== undefined) data.description = description?.trim() || null;
    if (isActive !== undefined) data.isActive = isActive;

    const updated = await db.youtubeVideo.update({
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
    console.error("[Admin Videos PATCH]", error);
    return apiError("Server error", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireStaff();
    const body = await req.json();
    const { id } = body as { id: string };

    if (!id) return apiError("id is required", 400);

    await db.youtubeVideo.delete({ where: { id } });

    return apiSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Videos DELETE]", error);
    return apiError("Server error", 500);
  }
}
