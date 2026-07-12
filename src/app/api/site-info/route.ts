import { NextResponse } from "next/server";
import { getPrayerTimes, getNextPrayer } from "@/lib/prayer-times";
import { getOnlineCount, getActiveToday } from "@/lib/online-counter";

// ============================================================
// GET /api/site-info  (PUBLIC)
// ============================================================
// Returns everything the eye-catching top bars need in one call:
//   - live Bangladesh time
//   - 5 prayer times + next prayer countdown
//   - time-based online-users count + active-today count
//   - the site's public base URL (derived from request headers)
// ============================================================

export async function GET(req: Request) {
  const now = new Date();
  const prayers = getPrayerTimes(now);
  const { next, diffLabel } = getNextPrayer(now);
  const online = getOnlineCount(now);
  const activeToday = getActiveToday(now);

  // Derive the site base URL from request headers (respects the
  // gateway / x-forwarded-* headers when present).
  const headers = new Headers(req.headers);
  const proto =
    headers.get("x-forwarded-proto") ||
    (headers.get("host")?.startsWith("localhost") ? "http" : "https");
  const host =
    headers.get("x-forwarded-host") || headers.get("host") || "localhost:3000";
  const baseUrl = `${proto}://${host}`;

  // Dhaka time string (12h with AM/PM, Bengali-friendly)
  const dhakaOffsetMs = 6 * 60 * 60 * 1000;
  const dhaka = new Date(now.getTime() + dhakaOffsetMs);
  let h = dhaka.getUTCHours();
  const m = dhaka.getUTCMinutes();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  const timeStr = `${h}:${String(m).padStart(2, "0")} ${ampm}`;

  // Date in Bengali
  const dateStr = new Intl.DateTimeFormat("bn-BD", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  }).format(now);

  return NextResponse.json({
    time: timeStr,
    date: dateStr,
    timestamp: now.toISOString(),
    prayers,
    nextPrayer: next,
    nextPrayerIn: diffLabel,
    onlineNow: online,
    activeToday,
    baseUrl,
  });
}
