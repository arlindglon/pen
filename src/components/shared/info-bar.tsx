"use client";

import { useEffect, useState } from "react";
import { Clock, Users } from "lucide-react";
import { useAutoHideOnScroll } from "@/hooks/use-auto-hide";

/**
 * InfoBar
 *
 * Sticky bar that sits right under the navbar (sticky top-16) and
 * surfaces three pieces of live context:
 *
 *   1. Live Bangladesh time (+ Bengali date on desktop)
 *   2. The 5 daily prayer times as pills; the next upcoming prayer
 *      gets an amber ring + "এরপর" badge.
 *   3. Online-now count (Bengali digits) + active today.
 *
 * --- Mobile-first & auto-hide ---
 *   • On MOBILE: collapses to a single compact horizontal strip
 *     (~40px tall) — [time + online] fixed on the left, the 5
 *     prayer pills scroll horizontally on the right. This keeps
 *     the bar tiny and readable on a 360px screen.
 *   • On DESKTOP (md+): a clean 3-column grid.
 *   • AUTO-HIDE: scrolls UP out of view (behind the navbar) when
 *     the user scrolls DOWN, and slides back DOWN when they scroll
 *     UP — so it never eats vertical space once the user is reading
 *     content. Always visible near the top of the page.
 *
 * Fetches `/api/site-info` on mount and re-polls every 30s.
 *
 * Exported as a NAMED export: `InfoBar`.
 */

// ---------- types ----------
interface PrayerTime {
  key: string;
  labelBn: string;
  labelEn: string;
  time: string;
  time12: string;
  icon: string;
}
interface SiteInfo {
  time: string;
  date: string;
  timestamp: string;
  prayers: PrayerTime[];
  nextPrayer: PrayerTime | null;
  nextPrayerIn: string;
  onlineNow: number;
  activeToday: number;
  baseUrl?: string;
}

// ---------- helpers ----------
const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBnDigits(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

/**
 * Convert a 12-hour Bengali-period prayer time string like "4:16 সকাল"
 * into fully-Bengali digits while keeping the Bengali word intact.
 * Only the leading digits/colon segment is converted; everything after
 * the first non-digit/non-colon character (the Bengali period word) is
 * preserved verbatim.
 */
function renderPrayerTime12(time12: string): string {
  if (!time12) return "";
  // Match leading digits/colon (e.g. "4:16"), keep the rest (e.g. " সকাল").
  const m = time12.match(/^([0-9:]+)(.*)$/);
  if (!m) return time12;
  return toBnDigits(m[1]) + m[2];
}

function computeNextPrayerKey(prayers: PrayerTime[], now: Date): string | null {
  if (!prayers.length) return null;
  const dhaka = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const nowMin = dhaka.getUTCHours() * 60 + dhaka.getUTCMinutes();
  for (const p of prayers) {
    const [h, m] = p.time.split(":").map(Number);
    const t = h * 60 + m;
    if (t > nowMin) return p.key;
  }
  return prayers[0].key;
}

// ---------- component ----------
export function InfoBar() {
  const [info, setInfo] = useState<SiteInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const { hidden, atTop } = useAutoHideOnScroll({ topReset: 90 });

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const res = await fetch("/api/site-info", { cache: "no-store" });
        if (!res.ok) return;
        const data: SiteInfo = await res.json();
        if (active) {
          setInfo(data);
          setLoading(false);
        }
      } catch {
        if (active) setLoading(false);
      }
    };
    fetchData();
    const id = setInterval(fetchData, 30_000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  const nextKey =
    info?.nextPrayer?.key ??
    (info ? computeNextPrayerKey(info.prayers, new Date()) : null);

  return (
    <div
      className="sticky top-16 z-40 w-full border-b border-emerald-500/15 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70 transition-transform duration-300 ease-out data-[hidden=true]:-translate-y-full"
      data-hidden={hidden}
      aria-label="লাইভ তথ্য বার"
    >
      {/* Mobile + Desktop share one container; two layouts via hidden/md:block */}
      <div className="container mx-auto px-2 py-1.5 sm:px-4 sm:py-2">
        {loading || !info ? (
          <SkeletonRow />
        ) : (
          <>
            {/* ============ MOBILE: 2 compact rows ============ */}
            <div className="md:hidden" aria-label="মোবাইল তথ্য স্ট্রিপ">
              {/* Row 1: Time + prominent online badge — evenly spaced */}
              <div className="flex items-center gap-2">
                {/* Time pill */}
                <div className="flex shrink-0 items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1.5 ring-1 ring-emerald-500/20">
                  <Clock className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-300" />
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {toBnDigits(info.time)}
                  </span>
                </div>

                {/* Online badge — prominent, fills remaining width */}
                <div
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-2.5 py-1.5 text-white shadow-sm ring-1 ring-emerald-500/40 dark:from-emerald-500 dark:to-teal-500"
                  aria-label={`এখন ${info.onlineNow} জন অনলাইন`}
                >
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="live-dot-pulse absolute inline-flex h-full w-full rounded-full bg-white" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-white" />
                  </span>
                  <span className="text-sm font-extrabold leading-none drop-shadow-sm">
                    {toBnDigits(info.onlineNow)}
                  </span>
                  <span className="text-[11px] font-semibold leading-none opacity-95">
                    জন অনলাইন এখন
                  </span>
                </div>
              </div>

              {/* Row 2: ALL 5 prayers — equal 5-col grid, clearly visible */}
              <div
                className="mt-1.5 grid grid-cols-5 gap-1"
                aria-label="পাঁচ ওয়াক্ত নামাজের সময়"
              >
                {info.prayers.map((p) => {
                  const isNext = p.key === nextKey;
                  return (
                    <div
                      key={p.key}
                      className={[
                        "flex flex-col items-center gap-0.5 rounded-lg px-1 py-1 text-center transition-colors",
                        isNext
                          ? "bg-amber-400/15 ring-1 ring-amber-400/70"
                          : "bg-background/70 ring-1 ring-border/50",
                      ].join(" ")}
                    >
                      <span aria-hidden className="text-sm leading-none">
                        {p.icon}
                      </span>
                      <span
                        className={[
                          "text-[10px] font-semibold leading-none",
                          isNext
                            ? "text-amber-800 dark:text-amber-200"
                            : "text-foreground/80",
                        ].join(" ")}
                      >
                        {p.labelBn}
                      </span>
                      <span
                        className={[
                          "text-[11px] font-bold leading-none",
                          isNext
                            ? "text-amber-700 dark:text-amber-200"
                            : "text-emerald-700 dark:text-emerald-300",
                        ].join(" ")}
                      >
                        {renderPrayerTime12(p.time12)}
                      </span>
                      {isNext && (
                        <span className="mt-0.5 rounded-full bg-amber-500 px-1 py-px text-[7px] font-bold uppercase leading-none text-white">
                          এরপর
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ============ DESKTOP: 3-column grid ============ */}
            <div className="hidden md:grid md:grid-cols-3 md:gap-3" aria-label="ডেস্কটপ তথ্য গ্রিড">
              {/* 1. Live BD time + date */}
              <section
                className="flex items-center gap-2.5 rounded-xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent px-3 py-2 shadow-sm"
                aria-label="বাংলাদেশের বর্তমান সময়"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">
                  <Clock className="h-5 w-5" />
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-lg font-bold tracking-tight text-emerald-700 dark:text-emerald-300">
                      {toBnDigits(info.time)}
                    </span>
                  </div>
                  <span className="block truncate text-xs text-muted-foreground">
                    {info.date}
                  </span>
                </div>
              </section>

              {/* 2. Prayer pills */}
              <section
                className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-teal-500/20 bg-gradient-to-br from-teal-500/10 via-emerald-500/5 to-transparent px-2.5 py-2 shadow-sm no-scrollbar md:flex-wrap md:overflow-x-visible"
                aria-label="পাঁচ ওয়াক্ত নামাজের সময়"
              >
                {info.prayers.map((p) => {
                  const isNext = p.key === nextKey;
                  return (
                    <div
                      key={p.key}
                      className={[
                        "relative flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                        isNext
                          ? "bg-amber-400/15 text-amber-800 ring-2 ring-amber-400/70 dark:text-amber-200"
                          : "bg-background/70 text-foreground/80 ring-1 ring-border/60",
                      ].join(" ")}
                    >
                      <span aria-hidden className="text-sm">
                        {p.icon}
                      </span>
                      <span className="font-semibold">{p.labelBn}</span>
                      <span
                        className={
                          isNext
                            ? "font-bold text-amber-700 dark:text-amber-200"
                            : "text-muted-foreground"
                        }
                      >
                        {renderPrayerTime12(p.time12)}
                      </span>
                      {isNext && (
                        <span className="ml-0.5 rounded-full bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow-sm">
                          এরপর
                        </span>
                      )}
                    </div>
                  );
                })}
              </section>

              {/* 3. Online users card */}
              <section
                className="relative flex items-center gap-2.5 overflow-hidden rounded-xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-amber-400/5 px-3 py-2 shadow-sm"
                aria-label="অনলাইন ব্যবহারকারী"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600/15 text-emerald-700 dark:text-emerald-300">
                  <Users className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-center gap-1.5">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="live-dot-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-500" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                    </span>
                    <span className="text-[11px] font-medium text-muted-foreground">
                      অনলাইন এখন
                    </span>
                    <span className="ml-auto text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                      {toBnDigits(info.onlineNow)}
                    </span>
                  </div>
                  <span className="block truncate text-[11px] text-muted-foreground">
                    আজ সক্রিয়:{" "}
                    <span className="font-semibold text-foreground/80">
                      {toBnDigits(info.activeToday)}
                    </span>
                  </span>
                </div>
              </section>
            </div>
          </>
        )}
      </div>

      {/* subtle bottom shadow when stuck (not at top) to separate from content */}
      {!atTop && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent"
        />
      )}
    </div>
  );
}

// ---------- loading skeleton ----------
function SkeletonRow() {
  return (
    <>
      {/* mobile skeleton — 2 rows */}
      <div className="md:hidden" aria-hidden>
        <div className="flex items-center gap-2">
          <div className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5">
            <div className="h-3.5 w-3.5 rounded shimmer" />
            <div className="h-3 w-12 rounded shimmer" />
          </div>
          <div className="h-6 flex-1 rounded-full shimmer" />
        </div>
        <div className="mt-1.5 grid grid-cols-5 gap-1">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-11 rounded-lg shimmer" />
          ))}
        </div>
      </div>
      {/* desktop skeleton */}
      <div className="hidden md:grid md:grid-cols-3 md:gap-3" aria-hidden>
        <div className="flex items-center gap-2.5 rounded-xl border border-border/50 px-3 py-2">
          <div className="h-9 w-9 shrink-0 rounded-lg shimmer" />
          <div className="flex-1 space-y-1">
            <div className="h-3 w-16 rounded shimmer" />
            <div className="h-2.5 w-28 rounded shimmer" />
          </div>
        </div>
        <div className="flex items-center gap-1.5 overflow-hidden rounded-xl border border-border/50 px-2.5 py-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-6 shrink-0 rounded-full shimmer"
              style={{ width: 64 + (i % 2) * 8 }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2.5 rounded-xl border border-border/50 px-3 py-2">
          <div className="h-9 w-9 shrink-0 rounded-lg shimmer" />
          <div className="flex-1 space-y-1">
            <div className="h-3 w-24 rounded shimmer" />
            <div className="h-2.5 w-20 rounded shimmer" />
          </div>
        </div>
      </div>
    </>
  );
}
