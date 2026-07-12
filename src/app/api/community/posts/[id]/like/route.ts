import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { apiError } from "@/lib/api-utils";
import { resolveCommunityAuthor } from "@/lib/guest-auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    const body = await req.json().catch(() => ({}));
    const guestToken = (body as { guestToken?: string }).guestToken;
    const { author } = await resolveCommunityAuthor(session, guestToken ?? null);
    if (!author) {
      return apiError("Please sign in or continue as guest", 401);
    }

    const { id: postId } = await params;
    const post = await db.post.findUnique({ where: { id: postId } });
    if (!post) {
      return apiError("Post not found", 404);
    }

    const existingLike = await db.like.findUnique({
      where: { userId_postId: { userId: author.id, postId } },
    });

    if (existingLike) {
      await db.like.delete({ where: { id: existingLike.id } });
      await db.post.update({
        where: { id: postId },
        data: { likeCount: { decrement: 1 } },
      });
      return NextResponse.json({ liked: false, likeCount: Math.max(0, post.likeCount - 1) });
    } else {
      await db.like.create({ data: { userId: author.id, postId } });
      await db.post.update({
        where: { id: postId },
        data: { likeCount: { increment: 1 } },
      });
      if (post.authorId !== author.id) {
        await db.notification.create({
          data: {
            userId: post.authorId,
            type: "POST_LIKE",
            title: "New like on your post",
            message: "Someone liked your post",
            link: `#community?post=${postId}`,
          },
        });
      }
      return NextResponse.json({ liked: true, likeCount: post.likeCount + 1 });
    }
  } catch (error) {
    console.error("[Like API]", error);
    return apiError("Failed to toggle like", 500);
  }
}
