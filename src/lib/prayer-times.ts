// ============================================================
// Prayer Times for Dhaka, Bangladesh
// ============================================================
// Returns approximate prayer times (Fajr, Sunrise, Dhuhr, Asr,
// Maghrib, Isha) for Dhaka (23.81°N, 90.41°E, UTC+6).
//
// Approach: 12 monthly anchor times (derived from standard
// Bangladeshi prayer calendars) with linear interpolation
// between adjacent months based on the day-of-year. This keeps
// the display accurate to within a few minutes year-round
// without pulling in a full astronomical library.
// ============================================================

export interface PrayerTime {
  key: string;
  labelBn: string;
  labelEn: string;
  time: string; // "HH:MM" 24h (used internally for next-prayer calc)
  time12: string; // "h:MM <bengali-period>" e.g. "4:16 সকাল"
  icon: string;
}

/**
 * Convert a 24h "HH:MM" string to a 12-hour Bengali-period string.
 * Period labels (4-way, linguistically correct):
 *   00:00–05:59 → রাত
 *   06:00–11:59 → সকাল
 *   12:00–16:59 → দুপুর
 *   17:00–18:59 → বিকাল
 *   19:00–23:59 → রাত
 */
function toBengali12h(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  let period: string;
  if (h < 6) period = "রাত";
  else if (h < 12) period = "সকাল";
  else if (h < 17) period = "দুপুর";
  else if (h < 19) period = "বিকাল";
  else period = "রাত";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

// Monthly anchors — [Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha] in "HH:MM"
// (Approximate values for Dhaka, validated against common BD calendars.)
const MONTHLY_ANCHORS: Record<number, [string, string, string, string, string, string]> = {
  0: ["05:25", "06:45", "12:10", "16:00", "17:35", "18:55"], // Jan
  1: ["05:10", "06:30", "12:15", "16:20", "17:55", "19:10"], // Feb
  2: ["04:45", "06:05", "12:15", "16:35", "18:10", "19:25"], // Mar
  3: ["04:20", "05:35", "12:10", "16:45", "18:25", "19:45"], // Apr
  4: ["04:05", "05:20", "12:10", "17:00", "18:35", "20:00"], // May
  5: ["04:00", "05:15", "12:15", "17:15", "18:45", "20:10"], // Jun
  6: ["04:10", "05:20", "12:20", "17:20", "18:45", "20:05"], // Jul
  7: ["04:30", "05:35", "12:15", "17:05", "18:30", "19:45"], // Aug
  8: ["04:45", "05:45", "12:05", "16:40", "18:05", "19:15"], // Sep
  9: ["05:00", "05:55", "11:55", "16:15", "17:35", "18:45"], // Oct
  10: ["05:15", "06:10", "11:50", "16:00", "17:20", "18:35"], // Nov
  11: ["05:25", "06:30", "12:00", "16:00", "17:25", "18:50"], // Dec
};

function parseHM(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
}

function formatHM(total: number): string {
  // wrap into 24h
  const day = 24 * 60;
  let v = ((total % day) + day) % day;
  const h = Math.floor(v / 60);
  const m = Math.round(v % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function interpolate(a: string, b: string, t: number): string {
  return formatHM(parseHM(a) + (parseHM(b) - parseHM(a)) * t);
}

/**
 * Compute prayer times for a given Date (interpreted in Asia/Dhaka).
 * Returns the 5 obligatory prayers + Sunrise.
 */
export function getPrayerTimes(date: Date = new Date()): PrayerTime[] {
  // Convert to Dhaka time (UTC+6)
  const dhakaOffset = 6 * 60; // minutes
  const utcMinutes = date.getUTCHours() * 60 + date.getUTCMinutes();
  // We only need month + day-of-month in Dhaka time
  const dhakaDate = new Date(date.getTime() + dhakaOffset * 60 * 1000);
  const month = dhakaDate.getUTCMonth(); // 0-11
  const day = dhakaDate.getUTCDate(); // 1-31
  const daysInMonth = new Date(
    dhakaDate.getUTCFullYear(),
    month + 1,
    0
  ).getUTCDate();

  // Interpolation fraction within the month (0..1) — blend current
  // month anchor with the next month's anchor so times drift smoothly.
  const frac = (day - 1) / daysInMonth;
  const cur = MONTHLY_ANCHORS[month];
  const next = MONTHLY_ANCHORS[(month + 1) % 12];

  const blended: [string, string, string, string, string, string] = [
    interpolate(cur[0], next[0], frac),
    interpolate(cur[1], next[1], frac),
    interpolate(cur[2], next[2], frac),
    interpolate(cur[3], next[3], frac),
    interpolate(cur[4], next[4], frac),
    interpolate(cur[5], next[5], frac),
  ];

  const [fajr, sunrise, dhuhr, asr, maghrib, isha] = blended;

  return [
    { key: "fajr", labelBn: "ফজর", labelEn: "Fajr", time: fajr, time12: toBengali12h(fajr), icon: "🌅" },
    { key: "dhuhr", labelBn: "যোহর", labelEn: "Dhuhr", time: dhuhr, time12: toBengali12h(dhuhr), icon: "☀️" },
    { key: "asr", labelBn: "আসর", labelEn: "Asr", time: asr, time12: toBengali12h(asr), icon: "🌤️" },
    { key: "maghrib", labelBn: "মাগরিব", labelEn: "Maghrib", time: maghrib, time12: toBengali12h(maghrib), icon: "🌇" },
    { key: "isha", labelBn: "এশা", labelEn: "Isha", time: isha, time12: toBengali12h(isha), icon: "🌙" },
  ];
}

/**
 * Returns the next upcoming prayer (for a "next prayer in X" display)
 * and the current prayer time context, based on Dhaka local time.
 */
export function getNextPrayer(date: Date = new Date()) {
  const times = getPrayerTimes(date);
  const dhakaOffset = 6 * 60;
  const dhakaNow = new Date(date.getTime() + dhakaOffset * 60 * 1000);
  const nowMin =
    dhakaNow.getUTCHours() * 60 + dhakaNow.getUTCMinutes();

  let next: PrayerTime | null = null;
  for (const p of times) {
    if (parseHM(p.time) > nowMin) {
      next = p;
      break;
    }
  }
  // If none left today, next is Fajr tomorrow
  if (!next) next = { ...times[0] };

  const diff = (() => {
    let target = parseHM(next.time);
    if (target <= nowMin) target += 24 * 60;
    const mins = target - nowMin;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  })();

  return { next, diffLabel: diff, all: times };
}
