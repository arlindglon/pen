"use client";

import { useState, useEffect, useRef } from "react";
import { BadgeCheck, X, Wallet } from "lucide-react";
import { formatBDT } from "@/lib/format";

interface SalaryNotif {
  id: string;
  name: string;
  address: string;
  salary: number;
}

export function FloatingSalaryNotification() {
  const [notifications, setNotifications] = useState<SalaryNotif[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [delay, setDelay] = useState(8000);
  const [mounted, setMounted] = useState(false);
  const indexRef = useRef(0);

  // Fetch notifications
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/salary/notifications");
        if (!res.ok) return;
        const data = await res.json();
        const notifs = data.notifications || data;
        if (active && Array.isArray(notifs) && notifs.length > 0) {
          const shuffled = [...notifs].sort(() => Math.random() - 0.5);
          setNotifications(shuffled);
          setDelay(data.delay || 8000);
          setMounted(true);
        }
      } catch {
        // silently fail
      }
    })();
    return () => { active = false; };
  }, []);

  // Rotation using interval - all setState calls are inside interval callback (allowed)
  useEffect(() => {
    if (notifications.length === 0 || dismissed) return;

    const cycleTime = delay + 5400; // visible time + transition gap

    const interval = setInterval(() => {
      indexRef.current = (indexRef.current + 1) % notifications.length;
      setCurrentIndex(indexRef.current);
    }, cycleTime);

    return () => clearInterval(interval);
  }, [notifications, dismissed, delay]);

  if (!mounted || notifications.length === 0 || dismissed) return null;

  const notif = notifications[currentIndex];
  if (!notif) return null;

  return (
    <div
      key={notif.id}
      className="fixed bottom-20 left-4 z-40 sm:bottom-4 sm:left-4 max-w-[300px] animate-slide-in-left"
    >
      <div className="relative rounded-xl border border-border bg-card/95 shadow-xl backdrop-blur-sm p-3 pr-8">
        <button
          onClick={() => setDismissed(true)}
          className="absolute right-1.5 top-1.5 rounded-md p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
          aria-label="Dismiss"
        >
          <X className="h-3.5 w-3.5" />
        </button>
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Wallet className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 mb-0.5">
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                Salary Paid
              </p>
              <BadgeCheck className="h-3.5 w-3.5 text-primary fill-primary/20" />
            </div>
            <p className="text-sm font-medium truncate">{notif.name}</p>
            <p className="text-xs text-muted-foreground truncate">{notif.address}</p>
            <p className="text-sm font-bold text-primary mt-0.5">
              {formatBDT(notif.salary)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
