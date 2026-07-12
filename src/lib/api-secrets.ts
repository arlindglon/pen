import { db } from "@/lib/db";

// ============================================================
// API SECRET TYPES
// ============================================================
// Each bot/cron endpoint has its own secret type. "ALL" matches
// any apiType — useful for a master API key that can call every
// bot endpoint.
// ============================================================

export const API_TYPES = [
  "TEXT_POST",
  "PHOTO_POST",
  "REPLY_REAL_USERS",
  "AUTO_REPLY",
  "REPLY_GUEST_POSTS",
  "ALL",
] as const;

export type ApiType = (typeof API_TYPES)[number];

// ============================================================
// SECRET GENERATION
// ============================================================

/**
 * Generates a new random secret string prefixed with `pw_`.
 * Format: `pw_<32 random alphanumeric chars>` (total length: 35).
 */
export function generateSecretString(): string {
  const chars =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let out = "";
  for (let i = 0; i < 32; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `pw_${out}`;
}

// ============================================================
// SECRET VALIDATION
// ============================================================

/**
 * Validates a provided API secret against:
 *   1. The master CRON_SECRET (env: CRON_SECRET, falls back to
 *      "parcelwork-cron-secret"). This always grants access to
 *      every apiType — it's the master key.
 *   2. Active ApiSecret records in the database. The record must
 *      be active, not expired, and either match the requested
 *      apiType exactly OR have apiType "ALL".
 *
 * On a successful DB match, the secret's `lastUsedAt` and
 * `useCount` are updated.
 *
 * Returns an object with `valid` and an optional `source` string
 * ("master" | "db" | "none") so callers can audit/record which
 * secret was used.
 */
export async function validateApiSecret(
  providedSecret: string | null | undefined,
  apiType: string
): Promise<{ valid: boolean; source: "master" | "db" | "none" }> {
  if (!providedSecret) return { valid: false, source: "none" };

  // 1. Check master CRON_SECRET first
  const cronSecret = process.env.CRON_SECRET || "parcelwork-cron-secret";
  if (providedSecret === cronSecret) {
    return { valid: true, source: "master" };
  }

  // 2. Look up the secret in the DB
  try {
    const record = await db.apiSecret.findUnique({
      where: { secret: providedSecret },
    });

    if (!record || !record.isActive) {
      return { valid: false, source: "none" };
    }

    // Check expiration
    if (record.expiresAt && record.expiresAt.getTime() < Date.now()) {
      return { valid: false, source: "none" };
    }

    // Check apiType — "ALL" matches anything
    if (record.apiType !== "ALL" && record.apiType !== apiType) {
      return { valid: false, source: "none" };
    }

    // Update lastUsedAt + useCount (fire-and-forget, don't block)
    await db.apiSecret
      .update({
        where: { id: record.id },
        data: {
          lastUsedAt: new Date(),
          useCount: { increment: 1 },
        },
      })
      .catch(() => {
        // ignore — usage tracking is non-critical
      });

    return { valid: true, source: "db" };
  } catch (error) {
    console.error("[api-secrets] validateApiSecret failed:", error);
    return { valid: false, source: "none" };
  }
}
