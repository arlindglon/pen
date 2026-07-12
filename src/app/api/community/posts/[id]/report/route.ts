import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/session";
import { apiError } from "@/lib/api-utils";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return apiError("Please sign in to report", 401);
    }

    const { id: postId } = await params;
    const body = await req.json();
    const { reason, description } = body as { reason?: string; description?: string };

    if (!reason) {
      return apiError("Reason is required", 400);
    }

    const post = await db.post.findUnique({ where: { id: postId } });
    if (!post) {
      return apiError("Post not found", 404);
    }

    await db.report.create({
      data: {
        reporterId: session.id,
        postId,
        reason,
        description: description || null,
      },
    });

    await db.post.update({
      where: { id: postId },
      data: { reportCount: { increment: 1 } },
    });

    return NextResponse.json({ success: true, message: "Report submitted. Thank you." });
  } catch (error) {
    console.error("[Report API]", error);
    return apiError("Failed to submit report", 500);
  }
}
