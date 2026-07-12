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

    const { id: commentId } = await params;
    const comment = await db.comment.findUnique({ where: { id: commentId } });
    if (!comment) {
      return apiError("Comment not found", 404);
    }

    const existingLike = await db.like.findUnique({
      where: { userId_commentId: { userId: author.id, commentId } },
    });

    if (existingLike) {
      await db.like.delete({ where: { id: existingLike.id } });
      await db.comment.update({
        where: { id: commentId },
        data: { likeCount: { decrement: 1 } },
      });
      return NextResponse.json({ liked: false, likeCount: Math.max(0, comment.likeCount - 1) });
    } else {
      await db.like.create({ data: { userId: author.id, commentId } });
      await db.comment.update({
        where: { id: commentId },
        data: { likeCount: { increment: 1 } },
      });
      return NextResponse.json({ liked: true, likeCount: comment.likeCount + 1 });
    }
  } catch (error) {
    console.error("[Comment Like API]", error);
    return apiError("Failed to toggle like", 500);
  }
}
