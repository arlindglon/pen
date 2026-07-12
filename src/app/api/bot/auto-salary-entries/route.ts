import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { validateApiSecret } from "@/lib/api-secrets";

// ============================================================
// BOT API: Auto-create salary entries from bot user profiles
// ============================================================
// Scans active bot users that have a salary > 0 AND a salaryDate
// that has arrived (<= now), and creates a SalaryEntry for each.
// Once a salary entry is created, the bot's salaryDate is cleared
// (set to null) so it won't be created again.
//
// Auth: validated via validateApiSecret(providedSecret, "ALL")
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

    const check = await validateApiSecret(providedSecret, "ALL");
    if (!check.valid) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check the auto_salary_enabled setting. If OFF, the API only
    // runs when force=true is passed (manual "Generate Now" button).
    const force = (body as { force?: boolean }).force === true;
    const setting = await db.siteSetting.findUnique({
      where: { key: "auto_salary_enabled" },
    });
    const isEnabled = setting?.value === "true";
    if (!isEnabled && !force) {
      return NextResponse.json({
        success: false,
        disabled: true,
        message: "Auto salary is OFF. Enable it or use force=true.",
        entriesCreated: 0,
      });
    }

    const now = new Date();
    // Find bot users with salary > 0 and salaryDate <= now
    const bots = await db.botUser.findMany({
      where: {
        isActive: true,
        salary: { gt: 0 },
        salaryDate: { lte: now },
      },
    });

    if (bots.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No bot users with due salary entries",
        entriesCreated: 0,
      });
    }

    const results: { botName: string; salary: number; date: string }[] = [];

    for (const bot of bots) {
      // Check if a salary entry already exists for this bot on this date
      // (avoid duplicates)
      const existing = await db.salaryEntry.findFirst({
        where: {
          name: bot.name,
          salary: bot.salary,
          date: bot.salaryDate ?? undefined,
        },
      });
      if (existing) {
        // Already created — clear the salaryDate
        await db.botUser.update({
          where: { id: bot.id },
          data: { salaryDate: null },
        });
        continue;
      }

      // Create the salary entry
      await db.salaryEntry.create({
        data: {
          name: bot.name,
          address: bot.address || "",
          district: bot.district || null,
          salary: bot.salary,
          date: bot.salaryDate!,
          isActive: true,
        },
      });

      // Clear the salaryDate so it won't fire again
      await db.botUser.update({
        where: { id: bot.id },
        data: { salaryDate: null },
      });

      results.push({
        botName: bot.name,
        salary: bot.salary,
        date: bot.salaryDate!.toISOString(),
      });
    }

    await db.cronLog.create({
      data: {
        jobName: "AUTO_SALARY_ENTRIES",
        status: "SUCCESS",
        message: `Created ${results.length} salary entries from bot profiles`,
        duration: Date.now() - startTime,
      },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      entriesCreated: results.length,
      entries: results,
    });
  } catch (error) {
    console.error("[Auto Salary Entries API]", error);
    return NextResponse.json(
      { error: "Failed to create salary entries" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");
  return POST(
    new NextRequest(req.url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ secret }),
    })
  );
}
