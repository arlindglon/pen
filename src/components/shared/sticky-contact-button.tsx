"use client";

import { useEffect, useState } from "react";
import { Headset, X } from "lucide-react";
import { navigateTo } from "@/lib/store";

/**
 * StickyContactButton
 * A persistent, eye-catching floating button fixed to the right edge of
 * the viewport on every page. Clicking it navigates to the Contact view.
 *
 * Features:
 * - Always visible (fixed right-center of screen)
 * - Animated pulse ring to grab attention
 * - Expands to show "যোগাযোগ করুন" text on hover
 * - Dismissible (collapses to a small icon, reappears on next page)
 */
export function StickyContactButton() {
  const [dismissed, setDismissed] = useState(false);

  // Reset dismissed state when hash (view) changes
  useEffect(() => {
    const onHashChange = () => setDismissed(false);
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  return (
    <div
      aria-live="polite"
      className="fixed right-0 top-1/2 z-50 -translate-y-1/2"
    >
      {dismissed ? (
        <button
          type="button"
          onClick={() => setDismissed(false)}
          aria-label="Show contact button"
          className="group flex h-12 w-12 items-center justify-center rounded-l-full bg-primary text-primary-foreground shadow-xl transition-all hover:w-14"
        >
          <Headset className="h-5 w-5" />
        </button>
      ) : (
        <div className="relative">
          {/* Pulsing ring */}
          <span
            aria-hidden
            className="absolute inset-0 -z-10 rounded-l-full bg-primary/40 animate-ping"
            style={{ animationDuration: "2s" }}
          />
          <button
            type="button"
            onClick={() => navigateTo("contact")}
            aria-label="Contact us"
            className={[
              "group relative flex items-center gap-2 overflow-hidden",
              "rounded-l-full py-4 pl-4 pr-5",
              "bg-gradient-to-br from-emerald-600 to-teal-600",
              "text-white font-semibold shadow-2xl",
              "ring-2 ring-emerald-400/50",
              "transition-all duration-300",
              "hover:pl-6 hover:pr-7",
              "trust-pulse",
            ].join(" ")}
          >
            {/* Shimmer overlay */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent opacity-0 transition-all duration-700 group-hover:translate-x-full group-hover:opacity-100"
            />
            <Headset className="relative h-5 w-5 shrink-0" />
            <span className="relative text-sm whitespace-nowrap writing-vertical">
              যোগাযোগ করুন
            </span>
            {/* Dismiss X */}
            <span
              role="button"
              tabIndex={0}
              onClick={(e) => {
                e.stopPropagation();
                setDismissed(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.stopPropagation();
                  setDismissed(true);
                }
              }}
              aria-label="Dismiss"
              className="absolute -top-1 -left-1 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-rose-500 text-white opacity-0 shadow-md transition-opacity group-hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
