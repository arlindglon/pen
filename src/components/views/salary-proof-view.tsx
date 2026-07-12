"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  Wallet,
  BadgeCheck,
  MapPin,
  Users,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { navigateTo } from "@/lib/store";
import {
  formatBDT,
  timeAgo,
  generateAvatar,
  getAvatarColor,
} from "@/lib/format";

interface SalaryEntry {
  id: string;
  name: string;
  address: string;
  district: string | null;
  salary: number;
  date: string;
  createdAt: string;
}

interface SalaryResponse {
  entries: SalaryEntry[];
  total: number;
  totalPaid: number;
}

export function SalaryProofView() {
  const { data: session, status } = useSession();
  const [entries, setEntries] = useState<SalaryEntry[]>([]);
  const [totalPaid, setTotalPaid] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  // Auth gating — redirect logged-out users to login
  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      navigateTo("login");
    }
  }, [session, status]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/salary?limit=100");
        if (!res.ok) return;
        const data: SalaryResponse = await res.json();
        if (!active) return;
        setEntries(data.entries || []);
        setTotalPaid(data.totalPaid || 0);
        setTotal(data.total || 0);
      } catch {
        // silently fail
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Unique worker count for the stats header
  const uniqueWorkers = new Set(entries.map((e) => e.name.toLowerCase())).size;

  if (status === "loading" || !session) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* ============ HEADER ============ */}
      <section className="relative overflow-hidden border-b border-border">
        {/* Emerald gradient backdrop */}
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(255,255,255,0.18),transparent_55%)]" />
        <div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-white/10 blur-3xl" />

        <div className="container relative mx-auto px-4 py-12 md:py-16">
          <div className="flex flex-col gap-6">
            {/* Back button */}
            <Button
              variant="secondary"
              size="sm"
              className="w-fit gap-2 bg-white/15 text-white hover:bg-white/25 hover:text-white border-white/20"
              onClick={() => navigateTo("home")}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Button>

            <div className="space-y-3">
              <Badge className="w-fit gap-1.5 bg-white/15 text-white border-white/20 hover:bg-white/20">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Payment Proofs
              </Badge>
              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white">
                Salary Payment Proofs
              </h1>
              <p className="max-w-2xl text-emerald-50/90 text-sm md:text-base">
                Every payment below is real, transferred via bKash/Nagad to our
                workers. We publish each verified transaction so you can see
                exactly who gets paid — and how much.
              </p>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4 max-w-2xl">
              <div className="rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm p-4">
                <div className="flex items-center gap-2 text-emerald-50/80 text-xs font-medium mb-1">
                  <Wallet className="h-3.5 w-3.5" />
                  Total Paid
                </div>
                <div className="text-xl md:text-2xl font-bold text-white">
                  {loading ? (
                    <Skeleton className="h-7 w-20 bg-white/20" />
                  ) : (
                    formatBDT(totalPaid)
                  )}
                </div>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm p-4">
                <div className="flex items-center gap-2 text-emerald-50/80 text-xs font-medium mb-1">
                  <Users className="h-3.5 w-3.5" />
                  Workers Paid
                </div>
                <div className="text-xl md:text-2xl font-bold text-white">
                  {loading ? (
                    <Skeleton className="h-7 w-12 bg-white/20" />
                  ) : (
                    <>{uniqueWorkers || total}</>
                  )}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm p-4">
                <div className="flex items-center gap-2 text-emerald-50/80 text-xs font-medium mb-1">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Transactions
                </div>
                <div className="text-xl md:text-2xl font-bold text-white">
                  {loading ? (
                    <Skeleton className="h-7 w-12 bg-white/20" />
                  ) : (
                    <>{total}</>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ SALARY GRID ============ */}
      <section className="container mx-auto px-4 py-12 flex-1">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {Array.from({ length: 9 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="h-32 rounded-b-none" />
                <CardContent className="p-4 space-y-3">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-6 w-1/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-20">
            <Wallet className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              No salary proofs published yet. Check back soon.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {entries.map((entry) => {
              const avatar = generateAvatar(entry.name);
              const avatarColor = getAvatarColor(entry.name);
              return (
                <Card
                  key={entry.id}
                  className="relative overflow-hidden border-border/60 transition-all hover:shadow-lg hover:-translate-y-0.5"
                >
                  {/* Decorative top accent */}
                  <div className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-500" />

                  {/* PAID stamp */}
                  <div className="pointer-events-none absolute top-3 right-3 rotate-12">
                    <span className="inline-flex items-center rounded-md border-2 border-emerald-500/70 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 bg-emerald-500/5">
                      Paid
                    </span>
                  </div>

                  <CardContent className="p-4 md:p-5">
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${avatarColor}`}
                        aria-hidden
                      >
                        {avatar}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-foreground truncate">
                          {entry.name}
                        </h3>
                        <p className="flex items-center gap-1 text-xs text-muted-foreground truncate">
                          <MapPin className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">
                            {entry.address}
                            {entry.district ? `, ${entry.district}` : ""}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-end justify-between gap-2">
                      <div>
                        <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                          Amount
                        </p>
                        <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                          {formatBDT(entry.salary)}
                        </p>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {timeAgo(entry.date || entry.createdAt)}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5 rounded-md bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      Verified Payment · bKash/Nagad Transfer
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* ============ CTA ============ */}
      <section className="border-t border-border bg-gradient-to-br from-emerald-500/5 via-teal-500/5 to-emerald-500/5">
        <div className="container mx-auto px-4 py-14 text-center">
          <div className="mx-auto max-w-2xl space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold">
              Want your name on this list next month?
            </h2>
            <p className="text-muted-foreground">
              Join thousands of Bangladeshi workers earning from home with
              parcel-based work. Registration is free — start your journey today.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Button
                size="lg"
                className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                onClick={() => navigateTo("signup")}
              >
                Register Now
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="gap-2"
                onClick={() => navigateTo("how-it-works")}
              >
                See How It Works
              </Button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
