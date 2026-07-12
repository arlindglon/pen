import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { autoModerate } from "@/lib/moderation";
import { apiError, apiSuccess, getErrorMessage } from "@/lib/api-utils";
import { triggerInstantBotReply } from "@/lib/instant-bot-reply";
import { resolveCommunityAuthor } from "@/lib/guest-auth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const cursor = searchParams.get("cursor");
    const limit = Math.min(parseInt(searchParams.get("limit") || "10"), 20);

    const posts = await db.post.findMany({
      where: { status: "PUBLISHED" },
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { createdAt: "desc" },
      include: {
        author: {
          select: { id: true, name: true, image: true, district: true, isBot: true, role: true },
        },
        botUser: { select: { id: true, name: true, image: true, district: true } },
        images: { orderBy: { position: "asc" } },
        _count: { select: { comments: true, likes: true } },
      },
    });

    let nextCursor: string | null = null;
    if (posts.length > limit) {
      const nextItem = posts.pop();
      nextCursor = nextItem?.id ?? null;
    }

    // Check if current user (or guest) liked each post
    const session = await getSession();
    const guestToken = searchParams.get("guestToken");
    const { author: viewer } = await resolveCommunityAuthor(session, guestToken);
    let likedPostIds: Set<string> = new Set();
    if (viewer) {
      const likes = await db.like.findMany({
        where: { userId: viewer.id, postId: { in: posts.map((p) => p.id) } },
        select: { postId: true },
      });
      likedPostIds = new Set(likes.map((l) => l.postId!));
    }

    return NextResponse.json({
      posts: posts.map((p) => ({
        ...p,
        hasLiked: likedPostIds.has(p.id),
        commentCount: p._count.comments,
        likeCount: p._count.likes,
        _count: undefined,
      })),
      nextCursor,
    });
  } catch (error) {
    console.error("[Posts GET]", error);
    return apiError("Failed to fetch posts", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    const body = await req.json();
    const { content, images, guestToken } = body as {
      content?: string;
      images?: { url: string; alt?: string }[];
      guestToken?: string;
    };

    const { author, source } = await resolveCommunityAuthor(session, guestToken ?? null);
    if (!author) {
      return apiError("Please sign in or continue as guest", 401);
    }

    if (!content || content.trim().length === 0) {
      return apiError("Post content is required", 400);
    }
    if (content.length > 2000) {
      return apiError("Post content is too long (max 2000 characters)", 400);
    }

    const moderation = await autoModerate(content);
    const status = moderation.status;

    const post = await db.post.create({
      data: {
        authorId: author.id,
        content: content.trim(),
        status,
        images: images?.length
          ? { create: images.map((img, i) => ({ imageUrl: img.url, altText: img.alt || null, position: i })) }
          : undefined,
      },
      include: {
        author: { select: { id: true, name: true, image: true, district: true, isBot: true, role: true } },
        images: true,
      },
    });

    await db.activityLog.create({
      data: {
        userId: author.id,
        action: status === "PENDING" ? "POST_FLAGGED" : "POST_CREATED",
        entity: "POST",
        entityId: post.id,
        metadata: moderation.reason,
      },
    });

    if (status === "PUBLISHED" && author.role !== "BOT") {
      void triggerInstantBotReply({
        postId: post.id,
        triggeringUserId: author.id,
        triggeringCommentId: null,
      });
    }

    return NextResponse.json({
      ...post,
      hasLiked: false,
      commentCount: 0,
      likeCount: 0,
      isGuest: source === "guest",
      message:
        status === "PENDING"
          ? "Your post is being reviewed by our moderation team and will appear shortly."
          : undefined,
    });
  } catch (error) {
    console.error("[Posts POST]", error);
    return apiError(getErrorMessage(error), 500);
  }
}
