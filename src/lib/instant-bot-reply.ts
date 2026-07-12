import { db } from "@/lib/db";
import {
  generateReplyToRealUserWithHistory,
  getActiveAiSettings,
  type ReplyHistoryItem,
} from "@/lib/ai";
import { autoModerate } from "@/lib/moderation";

// ============================================================
// Instant Bot Reply to REAL users
// ============================================================
// Fires (fire-and-forget) right after a REAL registered user
// creates a community post OR posts a comment/reply.
//
// Bot-selection rule (per the product brief):
//   • If the triggering content is a REPLY to an existing bot
//     comment → use THAT bot (the one the real user is talking to)
//     so the conversation continues with the same persona.
//   • Else, if the post already has any bot comment → use the
//     MOST RECENT bot commenter (keeps one persona per thread).
//   • Else (first engagement) → pick a RANDOM active bot.
//
// The bot then replies:
//   • to the triggering COMMENT (parentId = triggering comment id)
//     when the trigger is a comment, OR
//   • as a top-level comment on the POST when the trigger is a
//     brand-new post.
//
// Conversation history (post + recent comments in the thread) is
// passed to the AI so the same bot can naturally continue talking.
// ============================================================

export interface InstantReplyTrigger {
  postId: string;
  triggeringUserId: string;
  triggeringCommentId?: string | null; // null/undefined => trigger is the post itself
}

async function ensureBotUserAccount(bot: {
  id: string;
  name: string;
  image: string | null;
  district: string | null;
  address: string | null;
  bio: string | null;
}) {
  let acc = await db.user.findFirst({
    where: { name: bot.name, isBot: true },
  });
  if (!acc) {
    acc = await db.user.create({
      data: {
        email: `bot.${bot.name.toLowerCase().replace(/\s+/g, ".")}@parcelwork.bot`,
        name: bot.name,
        passwordHash: "bot-no-login",
        role: "BOT",
        isBot: true,
        image: bot.image,
        district: bot.district,
        address: bot.address,
        bio: bot.bio,
      },
    });
  }
  return acc;
}

export async function triggerInstantBotReply(
  trigger: InstantReplyTrigger
): Promise<void> {
  const startTime = Date.now();
  try {
    const settings = await getActiveAiSettings();
    if (settings.replyRealUsersEnabled === false) return;

    const post = await db.post.findUnique({
      where: { id: trigger.postId },
      include: {
        author: {
          select: { id: true, name: true, isBot: true },
        },
      },
    });
    if (!post) return;

    // Only reply to REAL users' posts (not bot posts)
    if (post.isBotPost) return;
    if (post.status !== "PUBLISHED") return;

    // Only reply when a REAL user triggered
    const triggerUser = await db.user.findUnique({
      where: { id: trigger.triggeringUserId },
      select: { id: true, name: true, isBot: true },
    });
    if (!triggerUser || triggerUser.isBot) return;

    // --- Determine which bot replies ---
    let chosenBotId: string | null = null;
    let chosenParentCommentId: string | null = null;

    if (trigger.triggeringCommentId) {
      const parentComment = await db.comment.findUnique({
        where: { id: trigger.triggeringCommentId },
        include: {
          author: { select: { id: true, name: true, isBot: true } },
        },
      });
      if (!parentComment) return;

      // The bot replies to the triggering comment (continues thread)
      chosenParentCommentId = parentComment.id;

      if (parentComment.isBot && parentComment.botUserId) {
        // Real user replied to a bot → SAME bot continues
        chosenBotId = parentComment.botUserId;
      }
    }

    if (!chosenBotId) {
      // Find the most recent bot comment on this post (if any)
      const recentBotComment = await db.comment.findFirst({
        where: { postId: post.id, isBot: true },
        orderBy: { createdAt: "desc" },
      });
      if (recentBotComment?.botUserId) {
        chosenBotId = recentBotComment.botUserId;
      }
    }

    // Load chosen bot (or pick a random active one for first engagement)
    let bot = chosenBotId
      ? await db.botUser.findUnique({ where: { id: chosenBotId } })
      : null;

    if (!bot || !bot.isActive) {
      const activeBots = await db.botUser.findMany({
        where: { isActive: true },
      });
      if (activeBots.length === 0) return;
      bot = activeBots[Math.floor(Math.random() * activeBots.length)];
    }
    if (!bot) return;

    // Avoid double-replying to the exact same trigger: if a bot
    // comment already exists whose parentId equals the trigger
    // comment (or as a top-level reply when trigger is the post),
    // skip to prevent duplicates.
    const alreadyReplied = await db.comment.findFirst({
      where: {
        postId: post.id,
        isBot: true,
        botUserId: bot.id,
        ...(chosenParentCommentId
          ? { parentId: chosenParentCommentId }
          : { parentId: null }),
      },
    });
    if (alreadyReplied) return;

    const botUserAccount = await ensureBotUserAccount(bot);

    // --- Build conversation history for the AI ---
    // Gather the thread leading to this trigger: the post content
    // + recent comments (top-level + the reply chain).
    const recentComments = await db.comment.findMany({
      where: { postId: post.id },
      orderBy: { createdAt: "asc" },
      take: 12,
      include: {
        author: { select: { id: true, name: true, isBot: true } },
      },
    });

    const history: ReplyHistoryItem[] = recentComments
      .filter((c) => c.id !== chosenParentCommentId) // exclude the trigger itself; AI sees up-to-just-before
      .slice(-6)
      .map((c) => ({
        author: c.isBot ? "bot" : "real",
        name: c.author?.name || "Someone",
        text: c.content,
      }));

    const replyContent = await generateReplyToRealUserWithHistory(
      bot.geminiPrompt || bot.bio || "",
      post.content,
      triggerUser.name || "bhai",
      history
    );

    const moderation = await autoModerate(replyContent);
    if (moderation.status !== "PUBLISHED") return;

    // Create the bot reply
    await db.comment.create({
      data: {
        postId: post.id,
        authorId: botUserAccount.id,
        content: replyContent,
        isBot: true,
        botUserId: bot.id,
        parentId: chosenParentCommentId, // null => top-level (post trigger)
      },
    });

    await db.post.update({
      where: { id: post.id },
      data: { commentCount: { increment: 1 } },
    });

    // The bot also LIKES the post (so the user gets a like notification
    // too — feels more natural and engaging).
    const existingLike = await db.like.findUnique({
      where: { userId_postId: { userId: botUserAccount.id, postId: post.id } },
    }).catch(() => null);
    if (!existingLike) {
      await db.like.create({
        data: { userId: botUserAccount.id, postId: post.id },
      }).catch(() => {});
      await db.post.update({
        where: { id: post.id },
        data: { likeCount: { increment: 1 } },
      }).catch(() => {});

      // Like notification
      await db.notification
        .create({
          data: {
            userId: trigger.triggeringUserId,
            type: "POST_LIKE",
            title: `${bot.name} আপনার পোস্ট লাইক করেছে`,
            message: "❤️ নতুন লাইক",
            link: `#community?post=${post.id}`,
          },
        })
        .catch(() => {});
    }

    // Notify the real user who triggered
    await db.notification
      .create({
        data: {
          userId: trigger.triggeringUserId,
          type: "POST_COMMENT",
          title: `${bot.name} replied to you`,
          message: replyContent.slice(0, 100),
          link: `#community?post=${post.id}`,
        },
      })
      .catch(() => {});

    await db.cronLog
      .create({
        data: {
          jobName: "INSTANT_BOT_REPLY",
          botUserId: bot.id,
          status: "SUCCESS",
          message: `Instant reply by ${bot.name} on post ${post.id} (parent=${
            chosenParentCommentId ?? "post"
          })`,
          duration: Date.now() - startTime,
        },
      })
      .catch(() => {});
  } catch (error) {
    console.error("[instant-bot-reply]", error);
    await db.cronLog
      .create({
        data: {
          jobName: "INSTANT_BOT_REPLY",
          status: "FAILED",
          message: error instanceof Error ? error.message : "Unknown error",
          duration: Date.now() - startTime,
        },
      })
      .catch(() => {});
  }
}
