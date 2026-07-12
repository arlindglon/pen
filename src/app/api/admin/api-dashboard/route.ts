import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { apiError, apiSuccess } from "@/lib/api-utils";
import { API_TYPES } from "@/lib/api-secrets";

// ============================================================
// Admin API Dashboard — GET
// ============================================================
// Returns the full definition of every cron-callable bot API,
// including:
//   - label, description, method, path
//   - the Gemini key field name (api1Key..api4Key) + its current
//     masked value (so the admin can configure a SEPARATE Gemini
//     key per API)
//   - the site's current base URL (so the UI can build full links)
//   - the master cron secret (masked) + every generated ApiSecret
//     for that apiType (full secret, copyable)
// ============================================================

export interface ApiDef {
  apiType: string;
  label: string;
  description: string;
  method: "GET" | "POST";
  path: string;
  geminiKeyField: string; // e.g. api1Key
  geminiKeyLabel: string;
  geminiKeyMasked: string;
  geminiKeySet: boolean;
}

export async function GET(req: NextRequest) {
  try {
    await requireAdmin();

    const headers = new Headers(req.headers);
    const proto =
      headers.get("x-forwarded-proto") ||
      (headers.get("host")?.startsWith("localhost") ? "http" : "https");
    const host =
      headers.get("x-forwarded-host") ||
      headers.get("host") ||
      "localhost:3000";
    const baseUrl = `${proto}://${host}`;

    const ai = await db.aiSetting.findFirst();
    const masterSecret = process.env.CRON_SECRET || "parcelwork-cron-secret";

    const apis: ApiDef[] = [
      {
        apiType: "TEXT_POST",
        label: "Generate Text Post",
        description:
          "Bot auto-generates & posts a community text post (cron-compatible). Uses API 1 Gemini key.",
        method: "GET",
        path: "/api/bot/text-post",
        geminiKeyField: "api1Key",
        geminiKeyLabel: "Gemini Key · API 1 (Text Post)",
        geminiKeyMasked: ai?.api1Key
          ? ai.api1Key.slice(0, 4) + "••••••" + ai.api1Key.slice(-4)
          : "",
        geminiKeySet: !!ai?.api1Key,
      },
      {
        apiType: "PHOTO_POST",
        label: "Generate Photo Post",
        description:
          "Bot auto-generates a photo post using a scraped blogger image (cron-compatible). Uses API 2 Gemini key.",
        method: "GET",
        path: "/api/bot/photo-post",
        geminiKeyField: "api2Key",
        geminiKeyLabel: "Gemini Key · API 2 (Photo Post)",
        geminiKeyMasked: ai?.api2Key
          ? ai.api2Key.slice(0, 4) + "••••••" + ai.api2Key.slice(-4)
          : "",
        geminiKeySet: !!ai?.api2Key,
      },
      {
        apiType: "REPLY_REAL_USERS",
        label: "Reply to Real Users",
        description:
          "Scans recent REAL-user posts/comments and posts supportive bot replies (cron-compatible). Uses API 3 Gemini key. NOTE: instant replies also fire automatically when a real user posts/comments.",
        method: "GET",
        path: "/api/bot/reply-real-users",
        geminiKeyField: "api3Key",
        geminiKeyLabel: "Gemini Key · API 3 (Reply to Real Users)",
        geminiKeyMasked: ai?.api3Key
          ? ai.api3Key.slice(0, 4) + "••••••" + ai.api3Key.slice(-4)
          : "",
        geminiKeySet: !!ai?.api3Key,
      },
      {
        apiType: "AUTO_REPLY",
        label: "Run Auto Reply",
        description:
          "Bots reply to other bot posts to keep the community active (cron-compatible). Uses API 4 Gemini key.",
        method: "GET",
        path: "/api/bot/auto-reply",
        geminiKeyField: "api4Key",
        geminiKeyLabel: "Gemini Key · API 4 (Auto Reply)",
        geminiKeyMasked: ai?.api4Key
          ? ai.api4Key.slice(0, 4) + "••••••" + ai.api4Key.slice(-4)
          : "",
        geminiKeySet: !!ai?.api4Key,
      },
      {
        apiType: "REPLY_GUEST_POSTS",
        label: "Reply to Guest Posts",
        description:
          "Scans recent GUEST (un-signed-up) posts and posts warm Bengali bot replies (cron-compatible). Uses API 5 Gemini key.",
        method: "GET",
        path: "/api/bot/reply-guest-posts",
        geminiKeyField: "api5Key",
        geminiKeyLabel: "Gemini Key · API 5 (Reply to Guest Posts)",
        geminiKeyMasked: ai?.api5Key
          ? ai.api5Key.slice(0, 4) + "••••••" + ai.api5Key.slice(-4)
          : "",
        geminiKeySet: !!ai?.api5Key,
      },
    ];

    // Attach secrets for each apiType + the "ALL" master secrets
    const allSecrets = await db.apiSecret.findMany({
      where: {
        OR: apis.map((a) => ({ apiType: a.apiType })),
      },
      orderBy: { createdAt: "desc" },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
      },
    });

    const masterSecrets = await db.apiSecret.findMany({
      where: { apiType: "ALL" },
      orderBy: { createdAt: "desc" },
    });

    return apiSuccess({
      baseUrl,
      masterSecret,
      apiTypes: API_TYPES,
      apis,
      secrets: allSecrets,
      masterSecrets,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return apiError("Unauthorized", 401);
    }
    if (error instanceof Error && error.message === "FORBIDDEN") {
      return apiError("Forbidden", 403);
    }
    console.error("[Admin API Dashboard GET]", error);
    return apiError("Server error", 500);
  }
}
