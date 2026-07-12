import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { generatePhotoCaption } from "@/lib/ai";
import { autoModerate } from "@/lib/moderation";

// Bot API 2: Photo + Text Post
// Flow: Select random bot -> Get unused image -> Read alt text -> Generate caption -> Publish -> Mark image used
export async function POST(req: NextRequest) {
  const startTime = Date.now();
  try {
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET || "parcelwork-cron-secret";
    const body = await req.json().catch(() => ({}));
    const providedSecret = (body as { secret?: string }).secret || authHeader?.replace("Bearer ", "");

    if (providedSecret !== cronSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Select a random active bot that has blogger sources with unused images
    const activeBots = await db.botUser.findMany({
      where: { isActive: true },
      include: {
        bloggerSources: {
          where: { isActive: true },
          include: {
            images: {
              where: { usedStatus: false },
              take: 10,
            },
          },
        },
      },
    });

    // Find bots with unused images
    const botsWithImages = activeBots.filter(
      (b) => b.bloggerSources.some((s) => s.images.length > 0)
    );

    if (botsWithImages.length === 0) {
      // Fallback: create a text post with a placeholder image
      const bot = activeBots[Math.floor(Math.random() * activeBots.length)];
      if (!bot) {
        return NextResponse.json({ error: "No active bots available" }, { status: 400 });
      }

      // Use a random stock image as fallback
      const fallbackImages = [
        { url: "https://picsum.photos/seed/bot-parcel-1/800/600", alt: "Parcels ready for processing" },
        { url: "https://picsum.photos/seed/bot-parcel-2/800/600", alt: "Home work station setup" },
        { url: "https://picsum.photos/seed/bot-parcel-3/800/600", alt: "Completed parcels stacked" },
        { url: "https://picsum.photos/seed/bot-parcel-4/800/600", alt: "Delivery packages sorted" },
        { url: "https://picsum.photos/seed/bot-parcel-5/800/600", alt: "Work from home setup" },
      ];
      const image = fallbackImages[Math.floor(Math.random() * fallbackImages.length)];

      const caption = await generatePhotoCaption(bot.geminiPrompt || bot.bio || "", image.alt);
      const moderation = await autoModerate(caption);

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

      const post = await db.post.create({
        data: {
          authorId: botUserAccount.id,
          content: caption,
          status: moderation.status,
          isBotPost: true,
          botUserId: bot.id,
          images: {
            create: [{ imageUrl: image.url, altText: image.alt, position: 0 }],
          },
        },
      });

      await db.botUser.update({
        where: { id: bot.id },
        data: { postCount: { increment: 1 } },
      });

      await db.cronLog.create({
        data: {
          jobName: "BOT_PHOTO_POST",
          botUserId: bot.id,
          status: "SUCCESS",
          message: `Created photo post (fallback): ${caption.slice(0, 80)}...`,
          duration: Date.now() - startTime,
        },
      });

      return NextResponse.json({ success: true, postId: post.id, botName: bot.name, content: caption, fallback: true });
    }

    // Select a random bot with images
    const bot = botsWithImages[Math.floor(Math.random() * botsWithImages.length)];

    // Find a source with unused images
    const sourceWithImages = bot.bloggerSources.find((s) => s.images.length > 0);
    if (!sourceWithImages) {
      return NextResponse.json({ error: "No images available" }, { status: 400 });
    }

    const image = sourceWithImages.images[Math.floor(Math.random() * sourceWithImages.images.length)];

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

    // Generate caption using AI based on alt text
    const caption = await generatePhotoCaption(
      bot.geminiPrompt || bot.bio || "",
      image.altText || "a parcel work photo"
    );
    const moderation = await autoModerate(caption);

    // Create the post
    const post = await db.post.create({
      data: {
        authorId: botUserAccount.id,
        content: caption,
        status: moderation.status,
        isBotPost: true,
        botUserId: bot.id,
        images: {
          create: [{ imageUrl: image.imageUrl, altText: image.altText, position: 0 }],
        },
      },
    });

    // Mark image as used
    await db.bloggerImage.update({
      where: { id: image.id },
      data: { usedStatus: true, usedInPost: post.id, usedAt: new Date() },
    });

    // Update bot post count
    await db.botUser.update({
      where: { id: bot.id },
      data: { postCount: { increment: 1 } },
    });

    // Log
    await db.cronLog.create({
      data: {
        jobName: "BOT_PHOTO_POST",
        botUserId: bot.id,
        status: "SUCCESS",
        message: `Created photo post: ${caption.slice(0, 80)}...`,
        duration: Date.now() - startTime,
      },
    });

    return NextResponse.json({
      success: true,
      postId: post.id,
      botName: bot.name,
      content: caption,
      imageUrl: image.imageUrl,
    });
  } catch (error) {
    console.error("[Bot Photo Post API]", error);
    await db.cronLog.create({
      data: {
        jobName: "BOT_PHOTO_POST",
        status: "FAILED",
        message: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      },
    }).catch(() => {});
    return NextResponse.json({ error: "Failed to create bot photo post" }, { status: 500 });
  }
}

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
