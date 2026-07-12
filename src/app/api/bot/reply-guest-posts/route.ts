import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateReplyToGuest, getActiveAiSettings } from "@/lib/ai";
import { autoModerate } from "@/lib/moderation";
import { validateApiSecret } from "@/lib/api-secrets";

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const authHeader = req.headers.get("authorization");
    const body = await req.json().catch(() => ({}));
    const providedSecret =
      (body as { secret?: string }).secret ||
      authHeader?.replace("Bearer ", "") ||
      null;

    const check = await validateApiSecret(providedSecret, "REPLY_GUEST_POSTS");
    if (!check.valid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const aiSettings = await getActiveAiSettings();
    if (aiSettings.replyRealUsersEnabled === false) {
      return NextResponse.json({ success: true, message: "Reply disabled in AI settings", repliesCreated: 0 });
    }

    const maxReplies = Math.min(
      (body as { maxReplies?: number }).maxReplies || aiSettings.replyRealUsersMaxReplies || 5,
      10
    );
    const intervalHours = aiSettings.replyRealUsersIntervalHours || 48;

    const recentGuestPosts = await db.post.findMany({
      where: {
        status: "PUBLISHED",
        isBotPost: false,
        createdAt: { gte: new Date(Date.now() - intervalHours * 60 * 60 * 1000) },
        comments: { none: { isBot: true } },
        author: { role: "GUEST", isBot: false },
      },
      take: maxReplies,
      orderBy: { createdAt: "desc" },
      include: { author: { select: { id: true, name: true, role: true, isBot: true } } },
    });

    if (recentGuestPosts.length === 0) {
      await db.cronLog.create({
        data: { jobName: "BOT_REPLY_GUEST_POSTS", status: "SUCCESS", message: "No guest posts needing bot replies", duration: Date.now() - startTime },
      }).catch(() => {});
      return NextResponse.json({ success: true, message: "No guest posts needing bot replies", repliesCreated: 0, postsChecked: 0 });
    }

    const activeBots = await db.botUser.findMany({ where: { isActive: true } });
    if (activeBots.length === 0) {
      return NextResponse.json({ error: "No active bots available" }, { status: 400 });
    }

    const results: { postId: string; botName: string; reply: string; postAuthor: string }[] = [];
    const usedBotIds = new Set<string>();

    for (const post of recentGuestPosts) {
      let availableBots = activeBots.filter((b) => !usedBotIds.has(b.id));
      if (availableBots.length === 0) {
        availableBots = activeBots;
        usedBotIds.clear();
      }
      const bot = availableBots[Math.floor(Math.random() * availableBots.length)];
      usedBotIds.add(bot.id);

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

      const replyContent = await generateReplyToGuest(
        bot.geminiPrompt || bot.bio || "",
        post.content,
        post.author.name || "বন্ধু"
      );

      const moderation = await autoModerate(replyContent);
      if (moderation.status !== "PUBLISHED") continue;

      await db.comment.create({
        data: { postId: post.id, authorId: botUserAccount.id, content: replyContent, isBot: true, botUserId: bot.id },
      });

      await db.post.update({ where: { id: post.id }, data: { commentCount: { increment: 1 } } });

      results.push({ postId: post.id, botName: bot.name, reply: replyContent, postAuthor: post.author.name || "Guest" });
    }

    await db.cronLog.create({
      data: { jobName: "BOT_REPLY_GUEST_POSTS", status: "SUCCESS", message: `Created ${results.length} replies to guest posts`, duration: Date.now() - startTime },
    }).catch(() => {});

    return NextResponse.json({ success: true, repliesCreated: results.length, postsChecked: recentGuestPosts.length, intervalHours, replies: results });
  } catch (error) {
    console.error("[Bot Reply Guest Posts API]", error);
    await db.cronLog.create({
      data: { jobName: "BOT_REPLY_GUEST_POSTS", status: "FAILED", message: error instanceof Error ? error.message : "Unknown error", duration: Date.now() - startTime },
    }).catch(() => {});
    return NextResponse.json({ error: "Failed to create replies" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");
  const maxReplies = searchParams.get("maxReplies");
  return POST(
    new NextRequest(req.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ secret, ...(maxReplies ? { maxReplies: Number(maxReplies) } : {}) }),
    })
  );
}
