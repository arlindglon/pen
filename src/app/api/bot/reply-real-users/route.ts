import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateReplyToRealUser, getActiveAiSettings } from "@/lib/ai";
import { autoModerate } from "@/lib/moderation";
import { validateApiSecret } from "@/lib/api-secrets";

// ============================================================
// BOT API 3: Reply to REAL USERS only (Cron-compatible)
// ============================================================
// Purpose: Scan recent posts authored by REAL users (isBotPost=false)
// that have no bot reply yet, and post a natural supportive comment
// from a random active bot. Uses dedicated API 3 settings + key
// (settings.api3Key + replyRealUsers* fields).
//
// Auth: validated via validateApiSecret(providedSecret, "REPLY_REAL_USERS")
// Supports GET (?secret=) and POST ({secret}).
// ============================================================

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const authHeader = req.headers.get("authorization");
    const body = await req.json().catch(() => ({}));
    const providedSecret =
      (body as { secret?: string }).secret ||
      authHeader?.replace("Bearer ", "") ||
      null;

    const check = await validateApiSecret(providedSecret, "REPLY_REAL_USERS");
    if (!check.valid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Respect the admin toggle
    const aiSettings = await getActiveAiSettings();
    if (aiSettings.replyRealUsersEnabled === false) {
      return NextResponse.json({
        success: true,
        message: "Reply-to-real-users is disabled in AI settings",
        repliesCreated: 0,
      });
    }

    const maxReplies = Math.min(
      (body as { maxReplies?: number }).maxReplies ||
        aiSettings.replyRealUsersMaxReplies ||
        5,
      10
    );
    const intervalHours = aiSettings.replyRealUsersIntervalHours || 48;

    // Find recent REAL-user posts (isBotPost=false) within the configured
    // window that have NO bot comments yet.
    const recentPosts = await db.post.findMany({
      where: {
        status: "PUBLISHED",
        isBotPost: false,
        createdAt: {
          gte: new Date(Date.now() - intervalHours * 60 * 60 * 1000),
        },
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
      await db.cronLog.create({
        data: {
          jobName: "BOT_REPLY_REAL_USERS",
          status: "SUCCESS",
          message: "No real-user posts needing bot replies",
          duration: Date.now() - startTime,
        },
      }).catch(() => {});

      return NextResponse.json({
        success: true,
        message: "No real-user posts needing bot replies",
        repliesCreated: 0,
        postsChecked: 0,
      });
    }

    const activeBots = await db.botUser.findMany({
      where: { isActive: true },
    });
    if (activeBots.length === 0) {
      return NextResponse.json(
        { error: "No active bots available" },
        { status: 400 }
      );
    }

    const results: {
      postId: string;
      botName: string;
      reply: string;
      postAuthor: string;
    }[] = [];
    const usedBotIds = new Set<string>();

    for (const post of recentPosts) {
      // Prefer unused bots this batch; reset pool if exhausted
      let availableBots = activeBots.filter((b) => !usedBotIds.has(b.id));
      if (availableBots.length === 0) {
        availableBots = activeBots;
        usedBotIds.clear();
      }

      const bot =
        availableBots[Math.floor(Math.random() * availableBots.length)];
      usedBotIds.add(bot.id);

      // Find or create the bot's user account
      let botUserAccount = await db.user.findFirst({
        where: { name: bot.name, isBot: true },
      });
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

      // Generate the reply using API 3 settings + key
      const replyContent = await generateReplyToRealUser(
        bot.geminiPrompt || bot.bio || "",
        post.content,
        post.author.name || "a fellow worker"
      );

      const moderation = await autoModerate(replyContent);
      if (moderation.status !== "PUBLISHED") {
        // Skip — don't post borderline replies to real users
        continue;
      }

      await db.comment.create({
        data: {
          postId: post.id,
          authorId: botUserAccount.id,
          content: replyContent,
          isBot: true,
          botUserId: bot.id,
        },
      });

      await db.post.update({
        where: { id: post.id },
        data: { commentCount: { increment: 1 } },
      });

      // Notify the real post author
      await db.notification.create({
        data: {
          userId: post.authorId,
          type: "POST_COMMENT",
          title: `${bot.name} commented on your post`,
          message: replyContent.slice(0, 100),
          link: "#community",
        },
      });

      results.push({
        postId: post.id,
        botName: bot.name,
        reply: replyContent,
        postAuthor: post.author.name || "Unknown",
      });
    }

    await db.cronLog.create({
      data: {
        jobName: "BOT_REPLY_REAL_USERS",
        status: "SUCCESS",
        message: `Created ${results.length} replies to real-user posts (checked ${recentPosts.length} in last ${intervalHours}h)`,
        duration: Date.now() - startTime,
      },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      repliesCreated: results.length,
      postsChecked: recentPosts.length,
      intervalHours,
      replies: results,
    });
  } catch (error) {
    console.error("[Bot Reply Real Users API]", error);
    await db.cronLog
      .create({
        data: {
          jobName: "BOT_REPLY_REAL_USERS",
          status: "FAILED",
          message: error instanceof Error ? error.message : "Unknown error",
          duration: Date.now() - startTime,
        },
      })
      .catch(() => {});
    return NextResponse.json(
      { error: "Failed to create replies" },
      { status: 500 }
    );
  }
}

// GET support for easy cron triggering
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");
  const maxReplies = searchParams.get("maxReplies");

  return POST(
    new NextRequest(req.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        secret,
        ...(maxReplies ? { maxReplies: Number(maxReplies) } : {}),
      }),
    })
  );
}
