import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { scrapeBloggerImages } from "@/lib/blogger-scraper";
import { apiError, apiSuccess } from "@/lib/api-utils";

// POST: Add a Blogger post URL to a bot and scrape images from it
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireStaffSafe();

    const { id: botId } = await params;
    const body = await req.json();
    const { url } = body as { url?: string };

    if (!url) {
      return apiError("Blogger URL is required", 400);
    }

    // Verify bot exists
    const bot = await db.botUser.findUnique({ where: { id: botId } });
    if (!bot) {
      return apiError("Bot user not found", 404);
    }

    // Check if source already exists
    const existing = await db.bloggerSource.findFirst({
      where: { botUserId: botId, url },
    });
    if (existing) {
      return apiError("This URL has already been added to this bot", 409);
    }

    // Scrape images from the Blogger URL
    const scrapeResult = await scrapeBloggerImages(url);

    if (scrapeResult.error) {
      return apiError(`Failed to scrape: ${scrapeResult.error}`, 400);
    }

    if (scrapeResult.images.length === 0) {
      return apiError("No images found in this blog post", 400);
    }

    // Create the blogger source record
    const source = await db.bloggerSource.create({
      data: {
        botUserId: botId,
        url,
        title: scrapeResult.title,
        isActive: true,
        imageCount: scrapeResult.images.length,
        lastScrapedAt: new Date(),
      },
    });

    // Save all scraped images
    const createdImages = await Promise.all(
      scrapeResult.images.map((img) =>
        db.bloggerImage.create({
          data: {
            sourceId: source.id,
            botUserId: botId,
            imageUrl: img.imageUrl,
            altText: img.altText || null,
            usedStatus: false,
          },
        })
      )
    );

    return apiSuccess({
      source: {
        id: source.id,
        url: source.url,
        title: source.title,
        imageCount: source.imageCount,
      },
      imagesAdded: createdImages.length,
      images: createdImages.map((img) => ({
        id: img.id,
        imageUrl: img.imageUrl,
        altText: img.altText,
        usedStatus: img.usedStatus,
      })),
    });
  } catch (error) {
    console.error("[Blogger Source Add API]", error);
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    return apiError("Failed to add blogger source", 500);
  }
}

// GET: List all blogger sources and their images for a bot
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireStaffSafe();

    const { id: botId } = await params;

    const sources = await db.bloggerSource.findMany({
      where: { botUserId: botId },
      include: {
        images: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return apiSuccess({
      sources: sources.map((s) => ({
        id: s.id,
        url: s.url,
        title: s.title,
        isActive: s.isActive,
        imageCount: s.imageCount,
        lastScrapedAt: s.lastScrapedAt,
        createdAt: s.createdAt,
        images: s.images.map((img) => ({
          id: img.id,
          imageUrl: img.imageUrl,
          altText: img.altText,
          usedStatus: img.usedStatus,
          usedInPost: img.usedInPost,
          usedAt: img.usedAt,
          createdAt: img.createdAt,
        })),
        usedCount: s.images.filter((img) => img.usedStatus).length,
        availableCount: s.images.filter((img) => !img.usedStatus).length,
      })),
    });
  } catch (error) {
    console.error("[Blogger Source List API]", error);
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    return apiError("Failed to fetch blogger sources", 500);
  }
}

// Helper - inline since we can't import easily in some contexts
async function requireStaffSafe() {
  const { getSession } = await import("@/lib/session");
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  if (session.role !== "ADMIN" && session.role !== "MODERATOR") {
    throw new Error("FORBIDDEN");
  }
  return session;
}
