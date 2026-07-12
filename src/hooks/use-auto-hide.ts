"use client";

import { useEffect, useState } from "react";

/**
 * useAutoHideOnScroll
 *
 * Scroll-direction-aware auto-hide for sticky bars.
 *
 * Behavior:
 *   • Always VISIBLE when near the top of the page (within `topReset` px).
 *   • HIDES when the user scrolls DOWN past `topReset` by more than
 *     `threshold` px in a single gesture/turn.
 *   • SHOWS again as soon as the user scrolls UP by more than `threshold`.
 *
 * Uses requestAnimationFrame + passive scroll listener for smoothness.
 *
 * Returns `{ hidden, atTop }`:
 *   - `hidden`  → true when the bar should be hidden (apply -translate-y-full etc.)
 *   - `atTop`   → true when within `topReset` of the top (useful for shadow tweaks)
 */
export function useAutoHideOnScroll(options?: {
  threshold?: number;
  topReset?: number;
}) {
  const threshold = options?.threshold ?? 10;
  const topReset = options?.topReset ?? 90;

  const [hidden, setHidden] = useState(false);
  const [atTop, setAtTop] = useState(true);

  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    let accDelta = 0;

    const update = () => {
      ticking = false;
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;

      const nearTop = y < topReset;
      setAtTop(nearTop);
      if (nearTop) {
        accDelta = 0;
        setHidden(false);
        return;
      }

      // Accumulate small movements so touch-pad micro-jitter doesn't
      // flicker the bar. Reset accumulator when direction flips.
      if ((accDelta > 0 && delta < 0) || (accDelta < 0 && delta > 0)) {
        accDelta = 0;
      }
      accDelta += delta;

      if (accDelta > threshold) {
        setHidden(true);
        accDelta = 0;
      } else if (accDelta < -threshold) {
        setHidden(false);
        accDelta = 0;
      }
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold, topReset]);

  return { hidden, atTop };
}
