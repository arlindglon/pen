// ============================================================
// Time-based "online users" counter (Asia/Dhaka)
// ============================================================
// Returns a fake-but-believable active-online count that varies
// by time of day (Bangladesh time, UTC+6). Designed to look
// "live": it jitters on every call but stays within a plausible
// band for the current hour.
//
// Bands (per the product brief):
//   Morning      06:00–11:59   →  50–120
//   Midday       12:00–13:59   →  200–600
//   Late afternoon 14:00–15:59 →  150–400   (low-traffic duhour)
//   Evening      16:00–19:59   →  400–900
//   Night        20:00–23:50   →  800–3000+
//   Late night   23:51–05:59   →  80–300
// ============================================================

function dhakaHourAndMinute(date: Date): { hour: number; minute: number; minuteOfDay: number } {
  const dhakaOffset = 6 * 60; // minutes
  const dhaka = new Date(date.getTime() + dhakaOffset * 60 * 1000);
  const hour = dhaka.getUTCHours();
  const minute = dhaka.getUTCMinutes();
  return { hour, minute, minuteOfDay: hour * 60 + minute };
}

function bandFor(hour: number, minuteOfDay: number): [number, number] {
  // Night peak: 20:00 -> 23:50
  if (hour >= 20 && minuteOfDay <= 23 * 60 + 50) return [800, 3000];
  // Late night 23:50 -> 05:59
  if (hour >= 23 && minuteOfDay > 23 * 60 + 50) return [80, 300];
  if (hour <= 5) return [80, 300];
  // Morning 06:00 -> 11:59
  if (hour >= 6 && hour < 12) return [50, 120];
  // Midday 12:00 -> 13:59
  if (hour >= 12 && hour < 14) return [200, 600];
  // Late afternoon 14:00 -> 15:59
  if (hour >= 14 && hour < 16) return [150, 400];
  // Evening 16:00 -> 19:59
  return [400, 900];
}

/**
 * Returns a believable online-now count for the current moment.
 * The value jitters call-to-call (±8% wiggle) so the UI feels live.
 */
export function getOnlineCount(date: Date = new Date()): number {
  const { hour, minuteOfDay } = dhakaHourAndMinute(date);
  const [min, max] = bandFor(hour, minuteOfDay);

  // Base pseudo-random within band, seeded by the second so it
  // updates frequently but smoothly.
  const t = date.getTime();
  const seed = Math.floor(t / 4000); // changes every 4s
  const r1 = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1;
  const r2 = Math.abs(Math.sin(seed * 78.233) * 12345.6789) % 1;
  const base = Math.floor(min + r1 * (max - min));
  const wiggle = Math.floor((r2 - 0.5) * 2 * (max - min) * 0.08);
  const value = Math.max(min, Math.min(max + 50, base + wiggle));
  return value;
}

/**
 * A slightly broader "total active today" style number for richer
 * display — scales the online count up by a stable factor plus
 * jitter. Kept within a believable 2k–60k range.
 */
export function getActiveToday(date: Date = new Date()): number {
  const online = getOnlineCount(date);
  const t = date.getTime();
  const seed = Math.floor(t / 60000); // per minute
  const r = Math.abs(Math.sin(seed * 3.7) * 9999) % 1;
  const factor = 6 + r * 4; // 6x–10x
  return Math.min(60000, Math.floor(online * factor));
}
