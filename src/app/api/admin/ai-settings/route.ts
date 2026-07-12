import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";

export async function GET() {
  try {
    await requireAdmin();

    const setting = await db.aiSetting.findFirst();

    if (!setting) {
      const created = await db.aiSetting.create({ data: {} });
      return apiSuccess(created);
    }

    return apiSuccess(setting);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin AI Settings GET]", error);
    return apiError("Server error", 500);
  }
}

export async function PUT(req: NextRequest) {
  try {
    await requireAdmin();
    const body = await req.json();

    const allowed: Record<string, "string" | "number" | "boolean"> = {
      geminiApiKey: "string",
      api1Key: "string",
      api2Key: "string",
      api3Key: "string",
      api4Key: "string",
      api5Key: "string",
      defaultTemp: "number",
      textPostPrompt: "string",
      photoPostPrompt: "string",
      autoReplyPrompt: "string",
      fallbackPrompt: "string",
      replyTone: "string",
      replyMaxLength: "number",
      safetyEnabled: "boolean",
      maxTokens: "number",
      replyAllowedStyles: "string",
      replyForbiddenStyles: "string",
      replyContext: "string",
      replyIntervalHours: "number",
      autoReplyEnabled: "boolean",
      // Reply-to-real-users (API 3) settings
      replyRealUsersEnabled: "boolean",
      replyRealUsersPrompt: "string",
      replyRealUsersAllowedStyles: "string",
      replyRealUsersForbiddenStyles: "string",
      replyRealUsersContext: "string",
      replyRealUsersIntervalHours: "number",
      replyRealUsersMaxReplies: "number",
      // Auto-reply (API 4) tuning
      autoReplyMaxReplies: "number",
    };

    const existing = await db.aiSetting.findFirst();
    if (!existing) {
      await db.aiSetting.create({ data: {} });
    }

    const data: Record<string, unknown> = {};
    for (const [key, type] of Object.entries(allowed)) {
      if (body[key] === undefined) continue;
      if (type === "number") data[key] = Number(body[key]);
      else if (type === "boolean") data[key] = Boolean(body[key]);
      else data[key] = String(body[key]);
    }

    const target = existing ?? (await db.aiSetting.findFirst());
    if (!target) return apiError("AI settings row missing", 500);

    const updated = await db.aiSetting.update({
      where: { id: target.id },
      data,
    });

    return apiSuccess(updated);
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin AI Settings PUT]", error);
    return apiError("Server error", 500);
  }
}
