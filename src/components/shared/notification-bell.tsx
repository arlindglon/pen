"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSession } from "next-auth/react";
import { Bell, Heart, MessageCircle, MessageSquare, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { navigateTo } from "@/lib/store";

// ============================================================
// NotificationBell
// ============================================================
// A sticky, always-visible notification bell that sits at the
// right edge of the viewport, ABOVE the StickyContactButton.
// Polls /api/notifications every 15s. When a new notification
// arrives, plays a beep sound + shows a toast. Clicking opens a
// dropdown with the full notification list; opening marks all as
// read.
//
// Only renders when the user is logged in.
// ============================================================

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

// --- Notification sound (Web Audio API, no file needed) ---
let _sharedAudioCtx: AudioContext | null = null;

function playNotificationSound(): void {
  try {
    if (typeof window === "undefined") return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;

    if (!_sharedAudioCtx) _sharedAudioCtx = new AC();
    const ctx = _sharedAudioCtx;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    const frequencies = [880, 1320];
    frequencies.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.0001, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.3, now + i * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.12 + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.32);
    });
  } catch {
    // best-effort
  }
}

function getNotificationIcon(type: string) {
  switch (type) {
    case "POST_LIKE":
      return <Heart className="h-4 w-4 text-rose-500" />;
    case "POST_COMMENT":
      return <MessageCircle className="h-4 w-4 text-emerald-600" />;
    case "COMMENT_REPLY":
      return <MessageSquare className="h-4 w-4 text-teal-600" />;
    default:
      return <Bell className="h-4 w-4 text-amber-500" />;
  }
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return "এইমাত্র";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} মিনিট আগে`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ঘন্টা আগে`;
  const d = Math.floor(h / 24);
  return `${d} দিন আগে`;
}

export function NotificationBell() {
  const { data: session } = useSession();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const [markingRead, setMarkingRead] = useState(false);
  const lastUnreadRef = useRef<number | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!session) return;
    try {
      const res = await fetch("/api/notifications?limit=20", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        notifications: NotificationItem[];
        unreadCount: number;
      };
      setNotifications(data.notifications);
      setUnreadCount((prev) => {
        const next = data.unreadCount;
        if (lastUnreadRef.current !== null && next > lastUnreadRef.current) {
          playNotificationSound();
          const latest = data.notifications[0];
          if (latest) {
            toast(`${latest.title}`, {
              description: latest.message || undefined,
              icon: <Bell className="h-4 w-4 text-amber-500" />,
            });
          }
        }
        lastUnreadRef.current = next;
        return next;
      });
    } catch {
      // silent
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;
    fetchNotifications();
    const id = window.setInterval(fetchNotifications, 15_000);
    return () => window.clearInterval(id);
  }, [session, fetchNotifications]);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  const handleNotificationClick = (link: string | null) => {
    if (!link) {
      navigateTo("community");
    } else {
      // link is like "#community?post=abc123" — set the hash directly
      // so the community view loads + can scroll to the specific post
      window.location.hash = link;
    }
    setOpen(false);
  };

  const handleOpen = async () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && unreadCount > 0) {
      setMarkingRead(true);
      try {
        await fetch("/api/notifications", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "mark_all_read" }),
        });
        setNotifications((prev) => prev.map((n) => (n.isRead ? n : { ...n, isRead: true })));
        setUnreadCount(0);
        lastUnreadRef.current = 0;
      } catch {
        toast.error("বিজ্ঞপ্তি পড়া হিসাবে চিহ্নিত করা যায়নি");
      } finally {
        setMarkingRead(false);
      }
    }
  };

  // Don't render if not logged in
  if (!session) return null;

  return (
    <div
      ref={dropdownRef}
      className="fixed right-0 z-50"
      style={{ top: "calc(50% - 160px)" }}
    >
      {/* Bell button + badge wrapper */}
      <div className="relative">
        <button
          type="button"
          onClick={handleOpen}
          aria-label="বিজ্ঞপ্তি"
          title="বিজ্ঞপ্তি"
          className={[
            "group relative flex items-center gap-2",
            "rounded-l-full py-4 pl-4 pr-4",
            "bg-gradient-to-br from-amber-500 to-orange-600",
            "text-white font-semibold shadow-2xl",
            "ring-2 ring-amber-400/50",
            "transition-all duration-300",
            "hover:pl-5",
            "trust-pulse",
          ].join(" ")}
        >
          <Bell className="relative h-6 w-6 shrink-0" />
        </button>
        {/* Badge — OUTSIDE the button so it's never clipped */}
        {unreadCount > 0 && (
          <span
            className="pointer-events-none absolute -top-3 -left-5 flex h-10 min-w-[40px] items-center justify-center rounded-full bg-rose-600 px-2.5 text-xl font-black text-white shadow-2xl ring-4 ring-white animate-bounce z-10"
            style={{ textShadow: "0 1px 3px rgba(0,0,0,0.7)" }}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-1rem)] rounded-lg border border-border bg-popover shadow-2xl z-50 overflow-hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-border bg-amber-50/60 dark:bg-amber-950/30">
            <div className="flex items-center gap-1.5">
              <Bell className="h-4 w-4 text-amber-600" />
              <p className="text-sm font-semibold">বিজ্ঞপ্তি</p>
            </div>
            <span className="text-xs text-muted-foreground">
              {unreadCount > 0 ? `${unreadCount} টি নতুন` : "সব পড়া হয়েছে"}
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto">
            {markingRead && notifications.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-xs">লোড হচ্ছে...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                <Bell className="h-6 w-6 mx-auto mb-2 opacity-40" />
                কোনো বিজ্ঞপ্তি নেই
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => handleNotificationClick(n.link)}
                  className={`flex w-full gap-2.5 px-3 py-2.5 border-b border-border/60 last:border-b-0 text-left transition-colors hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 ${
                    n.isRead ? "bg-transparent" : "bg-amber-50/60 dark:bg-amber-950/20"
                  }`}
                >
                  <div className="mt-0.5 flex-shrink-0">{getNotificationIcon(n.type)}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium leading-tight">{n.title}</p>
                    {n.message && (
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{n.message}</p>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-1">{timeAgo(n.createdAt)}</p>
                  </div>
                  {!n.isRead && (
                    <span className="mt-1 h-2 w-2 flex-shrink-0 rounded-full bg-emerald-500" aria-label="নতুন" />
                  )}
                </button>
              ))
            )}
          </div>

          <div className="px-3 py-2 border-t border-border bg-muted/30 flex items-center justify-between">
            <span className="text-[10px] text-muted-foreground">প্রতি ১৫ সেকেন্ডে রিফ্রেশ হয়</span>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950 px-2"
                onClick={handleOpen}
                disabled={markingRead}
              >
                <Check className="h-3 w-3 mr-1" />
                পড়া হিসাবে চিহ্নিত করুন
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
