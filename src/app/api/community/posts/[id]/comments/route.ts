import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { autoModerate } from "@/lib/moderation";
import { apiError } from "@/lib/api-utils";
import { triggerInstantBotReply } from "@/lib/instant-bot-reply";
import { resolveCommunityAuthor } from "@/lib/guest-auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await params;

    const comments = await db.comment.findMany({
      where: { postId, parentId: null },
      orderBy: { createdAt: "asc" },
      include: {
        author: {
          select: { id: true, name: true, image: true, district: true, isBot: true, role: true },
        },
        replies: {
          include: {
            author: {
              select: { id: true, name: true, image: true, district: true, isBot: true, role: true },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    // Check if current user (or guest) liked each comment
    const session = await getSession();
    const { searchParams } = new URL(req.url);
    const guestToken = searchParams.get("guestToken");
    const { author: viewer } = await resolveCommunityAuthor(session, guestToken);
    let likedCommentIds: Set<string> = new Set();
    if (viewer) {
      const allCommentIds = [
        ...comments.map((c) => c.id),
        ...comments.flatMap((c) => c.replies.map((r) => r.id)),
      ];
      const likes = await db.like.findMany({
        where: { userId: viewer.id, commentId: { in: allCommentIds } },
        select: { commentId: true },
      });
      likedCommentIds = new Set(likes.map((l) => l.commentId).filter(Boolean) as string[]);
    }

    return NextResponse.json(
      comments.map((c) => ({
        ...c,
        hasLiked: likedCommentIds.has(c.id),
        replies: c.replies.map((r) => ({
          ...r,
          hasLiked: likedCommentIds.has(r.id),
        })),
      }))
    );
  } catch (error) {
    console.error("[Comments GET]", error);
    return apiError("Failed to fetch comments", 500);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    const { id: postId } = await params;
    const body = await req.json();
    const { content, parentId, guestToken } = body as {
      content?: string;
      parentId?: string;
      guestToken?: string;
    };

    const { author, source } = await resolveCommunityAuthor(session, guestToken ?? null);
    if (!author) {
      return apiError("Please sign in or continue as guest", 401);
    }

    if (!content || content.trim().length === 0) {
      return apiError("Comment content is required", 400);
    }
    if (content.length > 500) {
      return apiError("Comment is too long (max 500 characters)", 400);
    }

    const post = await db.post.findUnique({ where: { id: postId } });
    if (!post) {
      return apiError("Post not found", 404);
    }

    const moderation = await autoModerate(content);
    const status = moderation.status;

    const comment = await db.comment.create({
      data: {
        postId,
        authorId: author.id,
        content: content.trim(),
        parentId: parentId || null,
      },
      include: {
        author: {
          select: { id: true, name: true, image: true, district: true, isBot: true, role: true },
        },
      },
    });

    if (status === "PUBLISHED") {
      await db.post.update({
        where: { id: postId },
        data: { commentCount: { increment: 1 } },
      });

      if (post.authorId !== author.id) {
        await db.notification.create({
          data: {
            userId: post.authorId,
            type: "POST_COMMENT",
            title: "New comment on your post",
            message: content.slice(0, 100),
            link: `#community?post=${postId}`,
          },
        });
      }

      if (parentId) {
        const parentComment = await db.comment.findUnique({ where: { id: parentId } });
        if (parentComment && parentComment.authorId !== author.id) {
          await db.notification.create({
            data: {
              userId: parentComment.authorId,
              type: "COMMENT_REPLY",
              title: "New reply to your comment",
              message: content.slice(0, 100),
              link: `#community?post=${postId}`,
            },
          });
        }
      }
    }

    if (status === "PUBLISHED" && author.role !== "BOT") {
      void triggerInstantBotReply({
        postId,
        triggeringUserId: author.id,
        triggeringCommentId: comment.id,
      });
    }

    return NextResponse.json({
      ...comment,
      hasLiked: false,
      replies: [],
      isGuest: source === "guest",
      message:
        status === "PENDING"
          ? "Your comment is being reviewed."
          : undefined,
    });
  } catch (error) {
    console.error("[Comments POST]", error);
    return apiError("Failed to create comment", 500);
  }
}
