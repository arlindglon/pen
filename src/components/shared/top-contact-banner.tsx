"use client";

import { useEffect, useState } from "react";
import { Phone } from "lucide-react";
import { useAutoHideOnScroll } from "@/hooks/use-auto-hide";

/**
 * TopContactBanner
 *
 * A thin full-width gradient bar (emerald → teal → amber) that sits
 * ABOVE the navbar and continuously scrolls (CSS marquee) the Bengali
 * job-details + contact info.
 *
 * Mobile-first:
 *   • 28px tall, text-[11px], single marquee line, no right-side badge.
 *   • Auto-hides on scroll-down, reappears on scroll-up (so it never
 *     eats precious mobile vertical space once the user is reading).
 *
 * Desktop (md+): 36px tall, text-[13px], plus a pulsing green
 * "N জন অনলাইন এখন" badge pinned on the right.
 *
 * Exported as a NAMED export: `TopContactBanner`.
 */

const DEFAULT_MARQUEE_TEXT =
  "📞 যোগাযোগ: 01351030191  ✦  💬 Imo / WhatsApp: 01351030191  ✦  🏠 বাসায় বসে কাজ — পার্সেল প্যাকিং (কলম)  ✦  💰 মাসিক বেতন ২৫,০০০৳ (অর্ধেক অগ্রিম ১২,৫০০৳)  ✦  📦 যেকোনো জেলা থেকে কাজ করতে পারবেন  ✦  🎁 প্রতি ঈদে বোনাস  ✦  রেজিস্ট্রেশন মাত্র ৩৫০৳  ✦  যোগাযোগ: 01351030191";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBnDigits(n: number | string): string {
  return String(n).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)]);
}

export function TopContactBanner() {
  const [onlineNow, setOnlineNow] = useState<number | null>(null);
  const [marqueeText, setMarqueeText] = useState<string>(DEFAULT_MARQUEE_TEXT);
  const { hidden } = useAutoHideOnScroll({ topReset: 60 });

  useEffect(() => {
    let active = true;
    const fetchOnline = async () => {
      try {
        const res = await fetch("/api/site-info", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active && typeof data.onlineNow === "number") {
          setOnlineNow(data.onlineNow);
        }
      } catch {
        /* ignore */
      }
    };
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/public-settings", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { top_marquee_text?: string };
        if (
          active &&
          typeof data.top_marquee_text === "string" &&
          data.top_marquee_text.trim().length > 0
        ) {
          setMarqueeText(data.top_marquee_text);
        }
      } catch {
        /* ignore */
      }
    };
    fetchOnline();
    fetchSettings();
    const id = setInterval(fetchOnline, 30_000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return (
    <div
      role="marquee"
      aria-label="যোগাযোগ ও কাজের তথ্য"
      className="relative z-[60] w-full overflow-hidden bg-gradient-to-r from-emerald-700 via-teal-600 to-amber-500 text-white shadow-md transition-transform duration-300 ease-out h-7 sm:h-9 data-[hidden=true]:-translate-y-full"
      data-hidden={hidden}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-black/10"
      />

      <div className="relative flex h-full w-full items-center">
        {/* Fixed phone icon */}
        <div className="flex h-full shrink-0 items-center gap-1 bg-black/15 px-2 backdrop-blur-sm sm:px-3">
          <Phone className="h-3.5 w-3.5 animate-pulse sm:h-4 sm:w-4" />
          <span className="hidden text-[10px] font-bold tracking-wide sm:inline sm:text-xs">
            LIVE
          </span>
        </div>

        {/* Marquee */}
        <div className="relative flex-1 overflow-hidden">
          <div className="marquee-track">
            <span
              className="px-2 text-[11px] font-medium sm:text-[13px]"
              style={{ textShadow: "0 1px 2px rgba(0,0,0,0.35)" }}
              suppressHydrationWarning
            >
              {marqueeText}
            </span>
            <span
              className="px-2 text-[11px] font-medium sm:text-[13px]"
              style={{ textShadow: "0 1px 2px rgba(0,0,0,0.35)" }}
              aria-hidden
              suppressHydrationWarning
            >
              {marqueeText}
            </span>
          </div>
        </div>

        {/* Right live count — desktop only */}
        <div className="hidden h-full shrink-0 items-center gap-2 bg-black/20 px-3 backdrop-blur-sm md:flex">
          <span className="relative flex h-2.5 w-2.5">
            <span className="live-dot-pulse absolute inline-flex h-full w-full rounded-full bg-emerald-300" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-300" />
          </span>
          <span
            className="text-xs font-semibold"
            style={{ textShadow: "0 1px 2px rgba(0,0,0,0.35)" }}
          >
            {onlineNow === null
              ? "লোড হচ্ছে…"
              : `${toBnDigits(onlineNow)} জন অনলাইন এখন`}
          </span>
        </div>
      </div>
    </div>
  );
}
