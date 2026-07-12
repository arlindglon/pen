import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generateBotPost } from "@/lib/ai";
import { autoModerate } from "@/lib/moderation";

// Bot API 1: Text Post
// Cron-compatible endpoint that creates a text-only community post from a random bot
export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    // Auth: require admin or cron secret
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET || "parcelwork-cron-secret";
    const body = await req.json().catch(() => ({}));
    const providedSecret = (body as { secret?: string }).secret || authHeader?.replace("Bearer ", "");

    if (providedSecret !== cronSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Select a random active bot
    const activeBots = await db.botUser.findMany({
      where: { isActive: true },
    });

    if (activeBots.length === 0) {
      return NextResponse.json({ error: "No active bots available" }, { status: 400 });
    }

    const bot = activeBots[Math.floor(Math.random() * activeBots.length)];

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

    // Generate content using AI
    const content = await generateBotPost(bot.geminiPrompt || bot.bio || "Write a short authentic post about parcel work experience.");

    // Auto-moderate
    const moderation = await autoModerate(content);

    // Create the post
    const post = await db.post.create({
      data: {
        authorId: botUserAccount.id,
        content,
        status: moderation.status,
        isBotPost: true,
        botUserId: bot.id,
      },
    });

    // Update bot post count
    await db.botUser.update({
      where: { id: bot.id },
      data: { postCount: { increment: 1 } },
    });

    // Log cron activity
    await db.cronLog.create({
      data: {
        jobName: "BOT_TEXT_POST",
        botUserId: bot.id,
        status: "SUCCESS",
        message: `Created post: ${content.slice(0, 80)}...`,
        duration: Date.now() - startTime,
      },
    });

    return NextResponse.json({
      success: true,
      postId: post.id,
      botName: bot.name,
      content,
      status: post.status,
    });
  } catch (error) {
    console.error("[Bot Text Post API]", error);
    await db.cronLog.create({
      data: {
        jobName: "BOT_TEXT_POST",
        status: "FAILED",
        message: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      },
    }).catch(() => {});
    return NextResponse.json({ error: "Failed to create bot post" }, { status: 500 });
  }
}

// Also support GET for easy cron triggering
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");
  const cronSecret = process.env.CRON_SECRET || "parcelwork-cron-secret";

  if (secret !== cronSecret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Re-call POST logic
  return POST(new NextRequest(req.url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ secret }),
  }));
}
