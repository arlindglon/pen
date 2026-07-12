import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateBotReply } from "@/lib/ai";
import { autoModerate } from "@/lib/moderation";
import { getActiveAiSettings } from "@/lib/ai";

// ============================================================
// BOT API 4: Community Auto Reply (Cron-compatible)
// ============================================================
// Purpose: Check the community for ANY new posts (bot OR real user).
// If a post has no bot reply yet, select a random bot and generate
// a natural supportive reply using admin-configured rules.
// ============================================================

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET || "parcelwork-cron-secret";
    const body = await req.json().catch(() => ({}));
    const providedSecret = (body as { secret?: string; maxReplies?: number }).secret || authHeader?.replace("Bearer ", "");

    if (providedSecret !== cronSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if auto-reply is enabled in settings
    const aiSettings = await getActiveAiSettings();
    if (aiSettings.autoReplyEnabled === false) {
      return NextResponse.json({
        success: true,
        message: "Auto-reply is disabled in AI settings",
        repliesCreated: 0,
      });
    }

    const maxReplies = Math.min((body as { maxReplies?: number }).maxReplies || 3, 10);
    const intervalHours = aiSettings.replyIntervalHours || 24;

    // Find recent posts (within the configured interval) that have NO bot replies yet
    // This checks ALL posts - both real user posts AND bot posts
    const recentPosts = await db.post.findMany({
      where: {
        status: "PUBLISHED",
        createdAt: { gte: new Date(Date.now() - intervalHours * 60 * 60 * 1000) },
        // Post has no bot comments yet
        comments: { none: { isBot: true } },
      },
      take: maxReplies,
      orderBy: { createdAt: "desc" },
      include: {
        author: {
          select: { id: true, name: true, district: true, isBot: true },
        },
      },
    });

    if (recentPosts.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No posts needing bot replies",
        repliesCreated: 0,
      });
    }

    // Get active bots
    const activeBots = await db.botUser.findMany({ where: { isActive: true } });
    if (activeBots.length === 0) {
      return NextResponse.json({ error: "No active bots available" }, { status: 400 });
    }

    const results: { postId: string; botName: string; reply: string; postAuthor: string }[] = [];
    const usedBotIds = new Set<string>();

    for (const post of recentPosts) {
      // Don't reply to our own bot's post with the same bot
      // Select a random bot, preferring ones not yet used in this batch
      let availableBots = activeBots.filter((b) => !usedBotIds.has(b.id));
      if (availableBots.length === 0) {
        availableBots = activeBots;
        usedBotIds.clear();
      }

      // If the post author is a bot, don't use the same bot to reply
      if (post.author.isBot) {
        const filtered = availableBots.filter(
          (b) => b.name !== post.author.name
        );
        if (filtered.length > 0) availableBots = filtered;
      }

      const bot = availableBots[Math.floor(Math.random() * availableBots.length)];
      usedBotIds.add(bot.id);

      // Find or create bot user account
      let botUserAccount = await db.user.findFirst({ where: { name: bot.name, isBot: true } });
      if (!botUserAccount) {
        botUserAccount = await db.user.create({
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

      // Generate reply using AI with admin-configured rules
      const replyContent = await generateBotReply(
        bot.geminiPrompt || bot.bio || "",
        post.content
      );

      // Auto-moderate the reply
      const moderation = await autoModerate(replyContent);

      if (moderation.status === "PUBLISHED") {
        // Create the comment (bot reply)
        await db.comment.create({
          data: {
            postId: post.id,
            authorId: botUserAccount.id,
            content: replyContent,
            isBot: true,
            botUserId: bot.id,
          },
        });

        // Update post comment count
        await db.post.update({
          where: { id: post.id },
          data: { commentCount: { increment: 1 } },
        });

        // Notify post author (only if it's a real user, not a bot)
        if (!post.author.isBot) {
          await db.notification.create({
            data: {
              userId: post.authorId,
              type: "POST_COMMENT",
              title: `${bot.name} commented on your post`,
              message: replyContent.slice(0, 100),
              link: "#community",
            },
          });
        }

        results.push({
          postId: post.id,
          botName: bot.name,
          reply: replyContent,
          postAuthor: post.author.name || "Unknown",
        });
      }
    }

    // Log cron activity
    await db.cronLog.create({
      data: {
        jobName: "BOT_AUTO_REPLY",
        status: "SUCCESS",
        message: `Created ${results.length} bot replies (checked ${recentPosts.length} posts in last ${intervalHours}h)`,
        duration: Date.now() - startTime,
      },
    });

    return NextResponse.json({
      success: true,
      repliesCreated: results.length,
      postsChecked: recentPosts.length,
      intervalHours,
      replies: results,
    });
  } catch (error) {
    console.error("[Bot Auto Reply API]", error);
    await db.cronLog.create({
      data: {
        jobName: "BOT_AUTO_REPLY",
        status: "FAILED",
        message: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      },
    }).catch(() => {});
    return NextResponse.json({ error: "Failed to create bot replies" }, { status: 500 });
  }
}

// Support GET for easy cron triggering
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");
  const cronSecret = process.env.CRON_SECRET || "parcelwork-cron-secret";

  if (secret !== cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return POST(new NextRequest(req.url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret }),
  }));
}
