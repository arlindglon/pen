import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    await requireStaff();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "all";
    const page = Math.max(parseInt(searchParams.get("page") || "1"), 1);
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 50);

    const where = {
      ...(status !== "all" ? { status } : {}),
    };

    const [posts, total] = await Promise.all([
      db.post.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              name: true,
              image: true,
              district: true,
              isBot: true,
              role: true,
            },
          },
          botUser: {
            select: { id: true, name: true, image: true },
          },
          images: {
            orderBy: { position: "asc" },
          },
          _count: {
            select: { comments: true, likes: true, reports: true },
          },
        },
      }),
      db.post.count({ where }),
    ]);

    return apiSuccess({
      posts,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Posts GET]", error);
    return apiError("Server error", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await requireStaff();
    const body = await req.json();
    const { id, status } = body as { id: string; status: string };

    if (!id) return apiError("Post id is required", 400);
    if (!["PUBLISHED", "REJECTED", "ARCHIVED", "PENDING"].includes(status)) {
      return apiError("Invalid status", 400);
    }

    const post = await db.post.findUnique({ where: { id } });
    if (!post) return apiError("Post not found", 404);

    const updated = await db.post.update({
      where: { id },
      data: { status },
    });

    // Moderation log
    await db.moderationLog.create({
      data: {
        moderatorId: user.id,
        action:
          status === "PUBLISHED"
            ? "APPROVE"
            : status === "REJECTED"
            ? "REJECT"
            : status === "ARCHIVED"
            ? "DELETE"
            : "EDIT",
        targetType: "POST",
        targetId: id,
        reason: `Status changed from ${post.status} to ${status}`,
      },
    });

    // Activity log
    await db.activityLog.create({
      data: {
        userId: user.id,
        action: `POST_${status}`,
        entity: "POST",
        entityId: id,
        metadata: `by ${user.email}`,
      },
    });

    return apiSuccess(updated);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Posts PATCH]", error);
    return apiError("Server error", 500);
  }
}

// ============================================================
// DELETE — permanently delete a post + its comments/likes/images
// ============================================================
export async function DELETE(req: NextRequest) {
  try {
    const user = await requireStaff();
    const body = await req.json();
    const { id, commentId, postId } = body as { id?: string; commentId?: string; postId?: string };

    // --- Delete a comment (and its replies + likes) ---
    if (commentId) {
      const comment = await db.comment.findUnique({ where: { id: commentId } });
      if (!comment) return apiError("Comment not found", 404);

      // Delete reply likes + replies → this comment's likes → this comment
      const replies = await db.comment.findMany({ where: { parentId: commentId }, select: { id: true } });
      if (replies.length > 0) {
        await db.like.deleteMany({ where: { commentId: { in: replies.map((r) => r.id) } } });
        await db.comment.deleteMany({ where: { parentId: commentId } });
      }
      await db.like.deleteMany({ where: { commentId } });
      await db.comment.delete({ where: { id: commentId } });

      // Decrement post comment count
      if (comment.postId) {
        await db.post.update({
          where: { id: comment.postId },
          data: { commentCount: { decrement: 1 } },
        }).catch(() => {});
      }

      await db.moderationLog.create({
        data: {
          moderatorId: user.id,
          action: "DELETE",
          targetType: "COMMENT",
          targetId: commentId,
          reason: "Comment deleted by admin",
        },
      });

      return apiSuccess({ deleted: true, type: "comment" });
    }

    // --- Delete a post ---
    if (!id) return apiError("Post id is required", 400);

    const post = await db.post.findUnique({ where: { id } });
    if (!post) return apiError("Post not found", 404);

    // Cascade: delete comments → likes → images → post
    await db.comment.deleteMany({ where: { postId: id } });
    await db.like.deleteMany({ where: { postId: id } });
    await db.postImage.deleteMany({ where: { postId: id } });
    await db.report.deleteMany({ where: { postId: id } });
    await db.post.delete({ where: { id } });

    // Logs
    await db.moderationLog.create({
      data: {
        moderatorId: user.id,
        action: "DELETE",
        targetType: "POST",
        targetId: id,
        reason: "Permanently deleted by admin",
      },
    });
    await db.activityLog.create({
      data: {
        userId: user.id,
        action: "POST_DELETED",
        entity: "POST",
        entityId: id,
        metadata: `by ${user.email}`,
      },
    });

    return apiSuccess({ deleted: true });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin Posts DELETE]", error);
    return apiError("Server error", 500);
  }
}
