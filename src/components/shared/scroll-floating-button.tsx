"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useSession } from "next-auth/react";
import {
  Wallet,
  Play,
  Users,
  ArrowRight,
  ChevronUp,
} from "lucide-react";
import { navigateTo } from "@/lib/store";

// ============================================================
// ScrollFloatingButton
// ============================================================
// A context-aware floating CTA that follows the user as they
// scroll the home page. It detects which major section is in
// view (salary / video / community) and re-themes itself
// accordingly. Clicking it routes logged-in users to the
// dedicated proof view, and logged-out users to the login page.
//
// Also renders a scroll-to-top button once the user has scrolled
// past 600px. The CTA itself hides when the user is near the top
// of the page (scrollY < 500).
// ============================================================

type SectionId = "salary-section" | "video-section" | "community-section";

interface SectionConfig {
  id: SectionId;
  label: string;
  view: "salary-proof" | "video-proof" | "community";
  color: {
    bg: string;
    glow: string;
    text: string;
    ring: string;
    shimmer: string;
  };
  icon: typeof Wallet;
}

const SECTIONS: SectionConfig[] = [
  {
    id: "salary-section",
    label: "View Salary Proofs",
    view: "salary-proof",
    color: {
      bg: "bg-emerald-600 hover:bg-emerald-700",
      glow: "shadow-[0_0_24px_rgba(16,185,129,0.55)]",
      text: "text-white",
      ring: "ring-emerald-400/40",
      shimmer: "from-emerald-200/40 via-white/30 to-emerald-200/40",
    },
    icon: Wallet,
  },
  {
    id: "video-section",
    label: "Watch Video Proofs",
    view: "video-proof",
    color: {
      bg: "bg-rose-600 hover:bg-rose-700",
      glow: "shadow-[0_0_24px_rgba(244,63,94,0.55)]",
      text: "text-white",
      ring: "ring-rose-400/40",
      shimmer: "from-rose-200/40 via-white/30 to-rose-200/40",
    },
    icon: Play,
  },
  {
    id: "community-section",
    label: "Join the Community",
    view: "community",
    color: {
      bg: "bg-cyan-600 hover:bg-cyan-700",
      glow: "shadow-[0_0_24px_rgba(8,145,178,0.55)]",
      text: "text-white",
      ring: "ring-cyan-400/40",
      shimmer: "from-cyan-200/40 via-white/30 to-cyan-200/40",
    },
    icon: Users,
  },
];

export function ScrollFloatingButton() {
  const { data: session, status } = useSession();
  const [activeSection, setActiveSection] = useState<SectionConfig | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [hidden, setHidden] = useState(true);
  const tickingRef = useRef(false);

  const computeActiveSection = useCallback(() => {
    tickingRef.current = false;
    const scrollY = window.scrollY;

    // Hide the CTA near the top of the page
    setHidden(scrollY < 500);
    // Show scroll-to-top once user scrolls past 600px
    setShowScrollTop(scrollY > 600);

    // Determine which tracked section is most prominently in the viewport.
    // We pick the one whose midpoint is closest to the viewport's vertical
    // centre AND currently intersects the viewport.
    const viewportMid = window.innerHeight / 2;
    let best: SectionConfig | null = null;
    let bestDistance = Infinity;

    for (const section of SECTIONS) {
      const el = document.getElementById(section.id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const inView =
        rect.bottom > window.innerHeight * 0.2 &&
        rect.top < window.innerHeight * 0.8;
      if (!inView) continue;
      const mid = rect.top + rect.height / 2;
      const distance = Math.abs(mid - viewportMid);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = section;
      }
    }

    setActiveSection(best);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      if (!tickingRef.current) {
        tickingRef.current = true;
        window.requestAnimationFrame(computeActiveSection);
      }
    };
    // Initial compute after layout settles
    const initial = window.requestAnimationFrame(computeActiveSection);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.cancelAnimationFrame(initial);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [computeActiveSection]);

  const handleClick = useCallback(() => {
    if (!activeSection) return;
    // Auth check: logged-in users go to the view; logged-out users are
    // sent to the login page first.
    if (status === "loading") return;
    if (session) {
      navigateTo(activeSection.view);
    } else {
      navigateTo("login");
    }
  }, [activeSection, session, status]);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Don't render anything while session is still loading or we're near top
  if (hidden && !showScrollTop) return null;

  const ActiveIcon = activeSection?.icon ?? ArrowRight;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-2"
    >
      {/* Scroll-to-top */}
      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-lg backdrop-blur-sm transition-transform hover:scale-110"
        >
          <ChevronUp className="h-5 w-5" />
        </button>
      )}

      {/* Section-aware CTA */}
      {!hidden && activeSection && (
        <button
          type="button"
          onClick={handleClick}
          aria-label={activeSection.label}
          className={[
            "group relative inline-flex items-center gap-2 overflow-hidden",
            "rounded-full px-5 py-3 text-sm font-semibold shadow-xl",
            "ring-2 transition-all duration-300",
            "trust-pulse",
            activeSection.color.bg,
            activeSection.color.text,
            activeSection.color.ring,
            activeSection.color.glow,
          ].join(" ")}
        >
          {/* Shimmer overlay on hover */}
          <span
            aria-hidden
            className={[
              "pointer-events-none absolute inset-0 -translate-x-full",
              "bg-gradient-to-r",
              activeSection.color.shimmer,
              "opacity-0 group-hover:opacity-100 group-hover:translate-x-full",
              "transition-all duration-700 ease-out",
            ].join(" ")}
          />
          <ActiveIcon className="relative h-4 w-4" />
          <span className="relative">{activeSection.label}</span>
          <ArrowRight className="relative h-4 w-4 transition-transform group-hover:translate-x-1" />
        </button>
      )}
    </div>
  );
}
