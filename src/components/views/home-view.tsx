"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  Package, Users, MapPin, TrendingUp, Shield, BadgeCheck,
  Play, ArrowRight, Wallet, Star, Quote, CheckCircle2, Sparkles,
  Heart, MessageCircle, Award, Building2, Zap, Gift,
  Eye, Clock, ChevronRight, HandHeart, Loader2, Plus, Send,
  Target, Layers, UserSearch, ShieldCheck, Megaphone, Rocket, Phone,
} from "lucide-react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { navigateTo } from "@/lib/store";
import { formatBDT, formatNumber, timeAgo, generateAvatar, getAvatarColor } from "@/lib/format";
import { ScrollFloatingButton } from "@/components/shared/scroll-floating-button";

interface Stats {
  totalWorkers: number; totalParcels: number; totalDistricts: number;
  communityMembers: number; totalPaid: number; realPostCount: number;
  realWorkerCount: number; companyName: string; establishedYear: string;
  homeVideoCount: number; homeSalaryCount: number; homeCommunityCount: number;
  latestSalaryName: string; latestSalaryAmount: number; latestSalaryDistrict: string;
  registrationFee: number;
}
interface SalaryEntry { id: string; name: string; address: string; district: string; salary: number; date: string; }
interface PreviewPost {
  id: string; content: string; createdAt: string;
  author: { id: string; name: string; image: string | null; district: string | null; isBot: boolean };
  images: { imageUrl: string; altText: string | null }[]; likeCount: number; commentCount: number;
}
interface HomeSectionConfig {
  id: string; sectionKey: string; badgeText: string; title: string; subtitle: string; order: number;
}
interface VideoPreview { id: string; title: string; thumbnail: string; videoId: string; category: string | null; views: number; }
interface Testimonial {
  id: string;
  name: string;
  role: string;
  district: string | null;
  content: string;
  rating: number;
  image: string | null;
  isActive: boolean;
  order: number;
}

export function HomeView() {
  const { data: session } = useSession();
  const [stats, setStats] = useState<Stats | null>(null);
  const [salaries, setSalaries] = useState<SalaryEntry[]>([]);
  const [salaryPage, setSalaryPage] = useState(1);
  const [salaryHasMore, setSalaryHasMore] = useState(true);
  const [salaryLoading, setSalaryLoading] = useState(false);
  const [videos, setVideos] = useState<VideoPreview[]>([]);
  const [videoPage, setVideoPage] = useState(1);
  const [videoHasMore, setVideoHasMore] = useState(true);
  const [videoLoading, setVideoLoading] = useState(false);
  const [posts, setPosts] = useState<PreviewPost[]>([]);
  const [communityCursor, setCommunityCursor] = useState<string | null>(null);
  const [communityHasMore, setCommunityHasMore] = useState(true);
  const [communityLoading, setCommunityLoading] = useState(false);
  const [homeSections, setHomeSections] = useState<HomeSectionConfig[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const [statsRes, sectionsRes, testimonialsRes] = await Promise.all([
          fetch("/api/stats"),
          fetch("/api/home-sections"),
          fetch("/api/testimonials"),
        ]);
        const statsData = statsRes.ok ? await statsRes.json() : null;
        if (statsData) setStats(statsData);
        if (sectionsRes.ok) {
          const sd = await sectionsRes.json();
          setHomeSections(sd.sections || []);
        }
        if (testimonialsRes.ok) {
          const td = await testimonialsRes.json();
          setTestimonials(td.testimonials || []);
        }
        const sc = statsData?.homeSalaryCount || 6;
        const cc = statsData?.homeCommunityCount || 4;
        const vc = statsData?.homeVideoCount || 3;
        const [salaryRes, postsRes, videosRes] = await Promise.all([
          fetch(`/api/salary?limit=${sc}&page=1`),
          fetch(`/api/community/posts?limit=${cc}`),
          fetch(`/api/videos?limit=${vc}&page=1`),
        ]);
        if (salaryRes.ok) { const d = await salaryRes.json(); setSalaries(d.entries || []); setSalaryHasMore(d.page < d.totalPages); }
        if (postsRes.ok) { const d = await postsRes.json(); setPosts(d.posts || []); setCommunityCursor(d.nextCursor); setCommunityHasMore(!!d.nextCursor); }
        if (videosRes.ok) { const d = await videosRes.json(); setVideos(d.videos || []); setVideoHasMore(d.page < d.totalPages); }
      } catch {}
    })();
  }, []);

  const loadMoreSalaries = useCallback(async () => {
    if (salaryLoading) return;
    if (!salaryHasMore) { navigateTo(session ? "salary-proof" : "login"); return; }
    setSalaryLoading(true);
    try {
      const np = salaryPage + 1;
      const res = await fetch(`/api/salary?limit=${stats?.homeSalaryCount || 6}&page=${np}`);
      if (res.ok) { const d = await res.json(); setSalaries(p => [...p, ...(d.entries || [])]); setSalaryPage(np); setSalaryHasMore(d.page < d.totalPages); }
    } catch {} finally { setSalaryLoading(false); }
  }, [salaryLoading, salaryHasMore, salaryPage, stats, session]);

  const loadMoreVideos = useCallback(async () => {
    if (videoLoading) return;
    if (!videoHasMore) { navigateTo(session ? "video-proof" : "login"); return; }
    setVideoLoading(true);
    try {
      const np = videoPage + 1;
      const res = await fetch(`/api/videos?limit=${stats?.homeVideoCount || 3}&page=${np}`);
      if (res.ok) { const d = await res.json(); setVideos(p => [...p, ...(d.videos || [])]); setVideoPage(np); setVideoHasMore(d.page < d.totalPages); }
    } catch {} finally { setVideoLoading(false); }
  }, [videoLoading, videoHasMore, videoPage, stats, session]);

  const loadMorePosts = useCallback(async () => {
    if (communityLoading) return;
    if (!communityHasMore) { navigateTo(session ? "community" : "login"); return; }
    setCommunityLoading(true);
    try {
      const res = await fetch(`/api/community/posts?limit=${stats?.homeCommunityCount || 4}${communityCursor ? `&cursor=${communityCursor}` : ""}`);
      if (res.ok) { const d = await res.json(); setPosts(p => [...p, ...(d.posts || [])]); setCommunityCursor(d.nextCursor); setCommunityHasMore(!!d.nextCursor); }
    } catch {} finally { setCommunityLoading(false); }
  }, [communityLoading, communityHasMore, communityCursor, stats, session]);

  const handleLike = () => { if (!session) { toast.error("❤️ লাইক করতে রেজিস্টার/লগইন করুন — ২ সেকেন্ডে ফ্রি!"); setTimeout(() => navigateTo("login"), 2000); } };
  const handleComment = () => { if (!session) { toast.error("💬 কমেন্ট করতে রেজিস্টার/লগইন করুন — ২ সেকেন্ডে ফ্রি!"); setTimeout(() => navigateTo("login"), 2000); } };

  return (
    <div className="flex flex-col">
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-amber-500/10" />
        <div className="absolute top-10 right-10 h-40 w-40 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="container relative mx-auto px-4 py-12 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                <Shield className="h-4 w-4" />
                {stats ? `${formatNumber(stats.totalWorkers)}+ কর্মী বিশ্বাস করে` : "Trusted by 3,200+"}
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              </div>
              {stats?.companyName && stats?.establishedYear && (
                <p suppressHydrationWarning className="text-sm text-muted-foreground">
                  বাংলাদেশের সবচেয়ে বিশ্বস্ত {stats.companyName} প্ল্যাটফর্ম · প্রতিষ্ঠিত {stats.establishedYear}
                </p>
              )}
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-[1.1] tracking-tight">
                বাড়িতে বসেই <span className="gradient-text">আয় করুন</span>
                <br />
                <span className="text-2xl md:text-3xl lg:text-4xl font-bold text-muted-foreground">নিরাপদ · নির্ভরযোগ্য · বাস্তব</span>
              </h1>
              <p className="text-lg text-muted-foreground leading-relaxed max-w-xl">
                অনলাইনে আয়ের নামে প্রতারণায় ক্লান্ত?
                <strong className="text-foreground"> আমরা শুধু কথা বলি না — প্রমাণ দেখাই।</strong>
                প্রতিটি বেতন, প্রতিটি কাজ, প্রতিটি গল্প — সব প্রকাশ্যে।
              </p>
              <div className="flex flex-wrap gap-3">
                <Button size="lg" onClick={() => navigateTo("how-it-works")} className="h-12 px-8 text-base shadow-lg shadow-primary/25"><Zap className="mr-2 h-5 w-5" />এখনই শুরু করুন</Button>
                <Button size="lg" variant="outline" onClick={() => navigateTo(session ? "community" : "login")} className="h-12 px-6 text-base"><Users className="mr-2 h-4 w-4" />কমিউনিটি দেখুন</Button>
              </div>
            </div>
            <div className="relative">
              <Card className="relative z-10 shadow-2xl border-emerald-500/20">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" />লাইভ পরিসংখ্যান</h3>
                    <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"><span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse" />Live</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-border bg-card/50 p-4"><div className="flex items-center gap-2 mb-2 text-emerald-600"><Users className="h-4 w-4" /></div><div className="text-2xl font-bold">{stats ? formatNumber(stats.totalWorkers) : "..."}</div><div className="text-xs text-muted-foreground">সক্রিয় কর্মী</div></div>
                    <div className="rounded-xl border border-border bg-card/50 p-4"><div className="flex items-center gap-2 mb-2 text-teal-600"><Package className="h-4 w-4" /></div><div className="text-2xl font-bold">{stats ? formatNumber(stats.totalParcels) : "..."}</div><div className="text-xs text-muted-foreground">সম্পন্ন পার্সেল</div></div>
                    <div className="rounded-xl border border-border bg-card/50 p-4"><div className="flex items-center gap-2 mb-2 text-cyan-600"><MapPin className="h-4 w-4" /></div><div className="text-2xl font-bold">{stats ? `${stats.totalDistricts}+` : "..."}</div><div className="text-xs text-muted-foreground">জেলা</div></div>
                    <div className="rounded-xl border border-border bg-card/50 p-4"><div className="flex items-center gap-2 mb-2 text-amber-600"><Wallet className="h-4 w-4" /></div><div className="text-2xl font-bold">{stats ? formatBDT(stats.totalPaid) : "..."}</div><div className="text-xs text-muted-foreground">মোট পরিশোধিত</div></div>
                  </div>
                </CardContent>
              </Card>
              {/* Eye-catching LIVE payment card */}
              <div className="absolute -bottom-8 -left-4 z-20 hidden md:block">
                <div className="relative">
                  <div className="absolute -inset-3 rounded-3xl bg-gradient-to-r from-emerald-400 via-teal-400 to-amber-400 opacity-40 blur-2xl animate-pulse" />
                  <div className="relative rounded-2xl border-2 border-emerald-500/50 bg-card shadow-2xl p-5 min-w-[240px] overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 animate-pulse" />
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div className="relative"><span className="absolute inline-flex h-3 w-3 rounded-full bg-emerald-400 opacity-75 animate-ping" /><span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" /></div>
                        <span className="text-[10px] font-extrabold text-emerald-600 uppercase tracking-widest">LIVE</span>
                      </div>
                      <div className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5"><BadgeCheck className="h-3.5 w-3.5 text-emerald-500" /><span className="text-[9px] font-bold text-emerald-600">VERIFIED</span></div>
                    </div>
                    <p className="text-xs text-muted-foreground mb-1">সর্বশেষ পেমেন্ট</p>
                    <div className="flex items-baseline gap-2 mb-1">
                      <p className="font-extrabold text-lg">{stats?.latestSalaryName?.split(" ")[0] || salaries[0]?.name?.split(" ")[0] || "—"}</p>
                      {stats?.latestSalaryDistrict && <p className="text-[11px] text-muted-foreground">· {stats.latestSalaryDistrict}</p>}
                    </div>
                    <p className="text-3xl font-black gradient-text mb-2">{formatBDT(stats?.latestSalaryAmount || salaries[0]?.salary || 0)}</p>
                    <div className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500/10 to-teal-500/10 border border-emerald-500/20 px-2 py-1.5">
                      <Wallet className="h-3 w-3 text-emerald-500" />
                      <span className="text-[10px] font-semibold text-emerald-600">bKash এ পরিশোধিত</span>
                      <CheckCircle2 className="h-3 w-3 text-emerald-500 ml-auto" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROBLEM AGITATION */}
      <section className="border-y border-border bg-muted/20 py-12">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <Badge variant="secondary" className="mb-2"><Eye className="h-3 w-3 mr-1" />সত্যিকারের সমস্যা</Badge>
            <h2 className="text-2xl md:text-3xl font-bold">অনলাইনে আয়ের নামে প্রতারণা থেকে ক্লান্ত?</h2>
            <p className="text-muted-foreground leading-relaxed">প্রতিদিন হাজারো মানুষ অনলাইনে স্ক্যামের শিকার হন।<strong className="text-foreground"> ফলে সত্যিকারের সুযোগও বিশ্বাস করা যায় না।</strong></p>
            <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-6 py-3"><HandHeart className="h-5 w-5 text-emerald-600" /><span className="font-semibold">আমরা এই সমস্যার সমাধান — পূর্ণ স্বচ্ছতা।</span></div>
          </div>
        </div>
      </section>

      {/* DYNAMIC SECTIONS — rendered in admin-configured order */}
      {(homeSections.length > 0 ? homeSections : [
        { id: "d1", sectionKey: "salary", badgeText: "💰 নগদ প্রমাণ", title: "টাকা পেয়েছে যারা — তাদের প্রমাণ দেখুন", subtitle: "প্রতিটি কর্মীর নাম, ঠিকানা ও বেতন — সব আসল। নিজের চোখে দেখুন কারা কত টাকা পেয়েছে।", order: 1 },
        { id: "d2", sectionKey: "video", badgeText: "🎬 ভিডিও প্রমাণ", title: "নিজের চোখে দেখুন — কাজ সত্যিকারের", subtitle: "শুধু শোনো না — নিজে চোখে দেখো।", order: 2 },
        { id: "d3", sectionKey: "community", badgeText: "💬 কমিউনিটি পরিবার", title: "শত শত কর্মী প্রতিদিন শেয়ার করছে", subtitle: "আমাদের পরিবারে যোগ দিন, নিজেও অভিজ্ঞতা শেয়ার করুন।", order: 3 },
      ]).map((cfg) => {
        if (cfg.sectionKey === "salary") {
          return (
            <section key={cfg.id} id="salary-section" className="relative py-16 bg-gradient-to-br from-emerald-50 via-teal-50 to-transparent dark:from-emerald-950/20 dark:via-teal-950/10 dark:to-transparent">
              <div className="container mx-auto px-4">
                <div className="text-center mb-10">
                  <Badge className="mb-3 bg-emerald-500/10 text-emerald-600 border-emerald-500/20"><Wallet className="h-3 w-3 mr-1" />{cfg.badgeText}</Badge>
                  <h2 className="text-3xl md:text-4xl font-extrabold mb-3">{cfg.title}</h2>
                  <p className="text-muted-foreground max-w-2xl mx-auto text-lg">{cfg.subtitle}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  {salaries.map((e) => (
                    <Card key={e.id} className="hover:shadow-xl transition-all hover:-translate-y-1 border-emerald-500/10 overflow-hidden relative">
                      <div className="absolute top-3 right-3 z-10 rotate-12"><div className="rounded-lg border-2 border-emerald-500 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600">✓ PAID</div></div>
                      <CardContent className="p-5">
                        <div className="flex items-center gap-3 mb-4">
                          <Avatar className="h-12 w-12 ring-2 ring-emerald-500/20"><AvatarFallback className={getAvatarColor(e.name)}>{generateAvatar(e.name)}</AvatarFallback></Avatar>
                          <div><p className="font-bold text-base">{e.name}</p><p className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{e.address}, {e.district}</p></div>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-dashed border-emerald-500/20">
                          <div><p className="text-xs text-muted-foreground">পেমেন্ট</p><p className="text-xs font-medium text-muted-foreground">{timeAgo(e.date)}</p></div>
                          <p className="text-2xl font-extrabold text-emerald-600">{formatBDT(e.salary)}</p>
                        </div>
                        <div className="mt-3 flex items-center gap-2 rounded-lg bg-emerald-500/5 p-2 border border-emerald-500/10"><BadgeCheck className="h-4 w-4 text-emerald-500" /><span className="text-xs text-emerald-600 font-medium">Verified Payment · bKash/Nagad Transfer</span></div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <div className="text-center">
                  <Button size="lg" onClick={loadMoreSalaries} disabled={salaryLoading} className="h-14 px-10 text-base shadow-xl shadow-emerald-500/30 animate-pulse hover:animate-none">
                    {salaryLoading ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" />লোড হচ্ছে...</> : salaryHasMore ? <><Plus className="mr-2 h-5 w-5" />আরও বেতন প্রমাণ দেখুন</> : <><Wallet className="mr-2 h-5 w-5" />সব প্রমাণ দেখতে রেজিস্টার করুন<ArrowRight className="ml-2 h-5 w-5" /></>}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-3">{salaryHasMore ? `আরও ${stats?.homeSalaryCount || 6}টি লোড হবে` : session ? "✓ লগইন করা — সম্পূর্ণ দেখুন" : "⚠ বাকি সব দেখতে লগইন করুন"}</p>
                </div>
              </div>
            </section>
          );
        }
        if (cfg.sectionKey === "video") {
          return (
            <section key={cfg.id} id="video-section" className="relative py-16 bg-gradient-to-br from-rose-50 via-amber-50 to-transparent dark:from-rose-950/20 dark:via-amber-950/10 dark:to-transparent">
              <div className="container mx-auto px-4">
                <div className="text-center mb-10">
                  <Badge className="mb-3 bg-rose-500/10 text-rose-600 border-rose-500/20"><Play className="h-3 w-3 mr-1" />{cfg.badgeText}</Badge>
                  <h2 className="text-3xl md:text-4xl font-extrabold mb-3">{cfg.title}</h2>
                  <p className="text-muted-foreground max-w-2xl mx-auto text-lg">{cfg.subtitle}</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                  {videos.map((v) => (
                    <Card key={v.id} className="overflow-hidden hover:shadow-xl transition-all hover:-translate-y-1 group cursor-pointer" onClick={() => navigateTo(session ? "video-proof" : "login")}>
                      <div className="relative aspect-video bg-muted overflow-hidden">
                        <img src={v.thumbnail} alt={v.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                        <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/40 transition-colors"><div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600 shadow-lg group-hover:scale-110 transition-transform"><Play className="h-6 w-6 text-white fill-white ml-0.5" /></div></div>
                        {v.category && <Badge className="absolute top-2 left-2" variant="secondary">{v.category}</Badge>}
                      </div>
                      <CardContent className="p-4"><h3 className="font-semibold text-sm line-clamp-2 mb-1">{v.title}</h3><p className="text-xs text-muted-foreground flex items-center gap-2"><Eye className="h-3 w-3" />{formatNumber(v.views)} জন দেখেছে</p></CardContent>
                    </Card>
                  ))}
                </div>
                <div className="text-center">
                  <Button size="lg" onClick={loadMoreVideos} disabled={videoLoading} className="h-14 px-10 text-base shadow-xl shadow-rose-500/30 bg-rose-600 hover:bg-rose-700 animate-pulse hover:animate-none">
                    {videoLoading ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" />লোড হচ্ছে...</> : videoHasMore ? <><Plus className="mr-2 h-5 w-5" />আরও ভিডিও প্রমাণ দেখুন</> : <><Play className="mr-2 h-5 w-5" />সব ভিডিও দেখতে রেজিস্টার করুন<ArrowRight className="ml-2 h-5 w-5" /></>}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-3">{videoHasMore ? `আরও ${stats?.homeVideoCount || 3}টি লোড হবে` : session ? "✓ লগইন করা" : "⚠ লগইন করুন"}</p>
                </div>
              </div>
            </section>
          );
        }
        if (cfg.sectionKey === "community") {
          return (
            <section key={cfg.id} id="community-section" className="relative py-16 bg-gradient-to-br from-cyan-50 via-teal-50 to-transparent dark:from-cyan-950/20 dark:via-teal-950/10 dark:to-transparent">
              <div className="container mx-auto px-4">
                <div className="text-center mb-10">
                  <Badge className="mb-3 bg-cyan-500/10 text-cyan-600 border-cyan-500/20"><MessageCircle className="h-3 w-3 mr-1" />{cfg.badgeText}</Badge>
                  <h2 className="text-3xl md:text-4xl font-extrabold mb-3">{cfg.title}</h2>
                  <p className="text-muted-foreground max-w-2xl mx-auto text-lg">{cfg.subtitle}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                  {posts.map((p) => <HomePostCard key={p.id} post={p} isAuthenticated={!!session} onLike={handleLike} onComment={handleComment} />)}
                </div>
                <div className="text-center">
                  <Button size="lg" onClick={loadMorePosts} disabled={communityLoading} className="h-14 px-10 text-base shadow-xl shadow-cyan-500/30 bg-cyan-600 hover:bg-cyan-700 animate-pulse hover:animate-none">
                    {communityLoading ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" />লোড হচ্ছে...</> : communityHasMore ? <><Plus className="mr-2 h-5 w-5" />আরও কমিউনিটি পোস্ট দেখুন</> : <><Users className="mr-2 h-5 w-5" />কমিউনিটিতে যোগ দিন<ArrowRight className="ml-2 h-5 w-5" /></>}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-3">{communityHasMore ? `আরও ${stats?.homeCommunityCount || 4}টি লোড হবে` : session ? "✓ লগইন করা" : "⚠ লগইন করুন"}</p>
                </div>
              </div>
            </section>
          );
        }
        return null;
      })}

      {/* HOW IT WORKS */}
      <section className="bg-muted/30 py-16">
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <Badge variant="secondary" className="mb-2"><Package className="h-3 w-3 mr-1" />কীভাবে কাজ করে</Badge>
            <h2 className="text-2xl md:text-3xl font-bold mb-3">মাত্র ৪টি ধাপে শুরু করুন</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[{s:1,t:"পার্সেল গ্রহণ",d:"পার্সেল আপনার ঠিকানায়",i:<Package className="h-6 w-6" />},{s:2,t:"কাজ সম্পন্ন",d:"নির্দেশনা অনুসরণ করুন",i:<CheckCircle2 className="h-6 w-6" />},{s:3,t:"পার্সেল ফেরত",d:"সম্পন্ন পার্সেল পাঠান",i:<ArrowRight className="h-6 w-6" />},{s:4,t:"বেতন গ্রহণ",d:"বিকাশে বেতন পান",i:<Wallet className="h-6 w-6" />}].map((item,i) => (
              <div key={item.s} className="relative">
                <Card className="h-full hover:shadow-lg transition-all hover:-translate-y-1"><CardContent className="p-6 text-center"><div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-primary">{item.i}</div><div className="text-xs font-bold text-primary mb-1">ধাপ {item.s}</div><h3 className="font-semibold mb-1">{item.t}</h3><p className="text-sm text-muted-foreground">{item.d}</p></CardContent></Card>
                {i<3 && <div className="hidden md:flex absolute top-1/2 -right-2 z-10 -translate-y-1/2"><ChevronRight className="h-5 w-5 text-primary/40" /></div>}
              </div>
            ))}
          </div>
          <div className="text-center mt-8"><Button size="lg" variant="outline" onClick={() => navigateTo("how-it-works")}>বিস্তারিত জানুন<ArrowRight className="ml-2 h-4 w-4" /></Button></div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="container mx-auto px-4 py-16">
        {testimonials.length > 0 ? (
          <>
            <div className="text-center mb-10">
              <Badge variant="secondary" className="mb-2"><Star className="h-3 w-3 mr-1 fill-amber-400 text-amber-400" />কর্মীদের কথা</Badge>
              <h2 className="text-2xl md:text-3xl font-bold">যারা বিশ্বাস করেছেন — তাদের অভিজ্ঞতা</h2>
              <p className="text-sm text-muted-foreground mt-2">আসল কর্মী, আসল গল্প — কোনো প্রতারণা নয়।</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-6xl mx-auto">
              {testimonials.map((t) => (
                <Card key={t.id} className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`h-4 w-4 ${i < t.rating ? "fill-amber-400 text-amber-400" : "fill-muted text-muted-foreground/40"}`} />
                        ))}
                      </div>
                      <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 text-[10px]">
                        <BadgeCheck className="h-3 w-3 mr-1" />Verified
                      </Badge>
                    </div>
                    <Quote className="h-7 w-7 text-primary/30 mb-2" />
                    <blockquote className="text-sm leading-relaxed mb-4 text-foreground/90 line-clamp-6">
                      &ldquo;{t.content}&rdquo;
                    </blockquote>
                    <div className="flex items-center gap-3 pt-3 border-t border-dashed border-primary/20">
                      <Avatar className="h-10 w-10">
                        {t.image ? <AvatarImage src={t.image} alt={t.name} /> : null}
                        <AvatarFallback className={getAvatarColor(t.name)}>{generateAvatar(t.name)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm truncate">{t.name}</p>
                        <p className="text-xs text-muted-foreground truncate">
                          {t.role}{t.district ? ` · ${t.district}` : ""}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        ) : (
          <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent max-w-4xl mx-auto">
            <CardContent className="p-8 md:p-12">
              <div className="flex justify-center mb-4 gap-0.5">{Array.from({length:5}).map((_,i)=><Star key={i} className="h-5 w-5 fill-amber-400 text-amber-400" />)}</div>
              <Quote className="h-10 w-10 text-primary/30 mx-auto mb-4" />
              <blockquote className="text-xl md:text-2xl font-medium leading-relaxed mb-6 text-center">&ldquo;প্রথমে ভেবেছিলাম এটাও স্ক্যাম হবে। কিন্তু প্রথম পেমেন্ট পাওয়ার পর বুঝলাম — এটা সত্যিই রিয়েল। এখন প্রতি মাসে ৮ হাজার টাকা আয় করছি বাড়িতে বসে।&rdquo;</blockquote>
              <div className="flex items-center justify-center gap-3">
                <Avatar className="h-12 w-12"><AvatarFallback className={getAvatarColor("Sabbir Ahmed")}>SA</AvatarFallback></Avatar>
                <div className="text-left"><p className="font-semibold">Sabbir Ahmed</p><p className="text-sm text-muted-foreground">রংপুর · ২০২৩ সাল থেকে</p></div>
                <Badge variant="secondary" className="ml-2 bg-emerald-500/10 text-emerald-600"><BadgeCheck className="h-3 w-3 mr-1" />Verified</Badge>
              </div>
            </CardContent>
          </Card>
        )}
      </section>

      {/* IRRESISTIBLE OFFER — BRAINWASH SECTION */}
      <IrresistibleOfferSection registrationFee={stats?.registrationFee ?? 510} />

      <ScrollFloatingButton />
    </div>
  );
}

// HomePostCard — Interactive community post
interface HomeComment { id: string; content: string; createdAt: string; isBot: boolean; likeCount: number; author: { id: string; name: string; image: string | null; district: string | null; isBot: boolean }; replies: HomeComment[]; }

function HomePostCard({ post, isAuthenticated, onLike, onComment }: { post: PreviewPost; isAuthenticated: boolean; onLike: () => void; onComment: () => void; }) {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<HomeComment[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentText, setCommentText] = useState("");

  const fetchComments = useCallback(async () => {
    setLoadingComments(true);
    try { const res = await fetch(`/api/community/posts/${post.id}/comments`); if (res.ok) setComments(await res.json() || []); } catch {} finally { setLoadingComments(false); }
  }, [post.id]);

  const toggleComments = () => { if (!showComments && comments.length === 0) fetchComments(); setShowComments(!showComments); };

  const handleLikeClick = () => { if (!isAuthenticated) { onLike(); return; } fetch(`/api/community/posts/${post.id}/like`, { method: "POST" }).catch(() => {}); };
  const handleCommentSubmit = () => {
    if (!isAuthenticated) { onComment(); return; }
    if (!commentText.trim()) return;
    fetch(`/api/community/posts/${post.id}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: commentText.trim() }) }).then(() => { setCommentText(""); fetchComments(); }).catch(() => {});
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="h-10 w-10">{post.author.image ? <AvatarImage src={post.author.image} alt={post.author.name} /> : null}<AvatarFallback className={getAvatarColor(post.author.name)}>{generateAvatar(post.author.name)}</AvatarFallback></Avatar>
          <div><p className="font-semibold text-sm flex items-center gap-1">{post.author.name}{post.author.isBot && <BadgeCheck className="h-3.5 w-3.5 text-primary" />}</p><p className="text-xs text-muted-foreground">{post.author.district} · {timeAgo(post.createdAt)}</p></div>
        </div>
        <p className="text-sm mb-3 whitespace-pre-wrap break-words">{post.content}</p>
        {post.images && post.images.length > 0 && <div className="mb-3 rounded-lg overflow-hidden aspect-video bg-muted"><img src={post.images[0].imageUrl} alt={post.images[0].altText || ""} className="w-full h-full object-cover" loading="lazy" /></div>}
        <div className="flex items-center gap-4 text-sm text-muted-foreground pt-3 border-t border-border">
          <button onClick={handleLikeClick} className="flex items-center gap-1 hover:text-rose-500 transition-colors"><Heart className="h-4 w-4" />{post.likeCount}</button>
          <button onClick={toggleComments} className="flex items-center gap-1 hover:text-cyan-500 transition-colors"><MessageCircle className="h-4 w-4" />{post.commentCount}</button>
        </div>
        {showComments && (
          <div className="mt-3 pt-3 border-t border-border space-y-3">
            {loadingComments && <p className="text-xs text-muted-foreground text-center py-2">কমেন্ট লোড হচ্ছে...</p>}
            {!loadingComments && comments.length > 0 && (
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {comments.map((c) => (
                  <div key={c.id} className="flex gap-2.5">
                    <Avatar className="h-8 w-8 shrink-0">{c.author.image ? <AvatarImage src={c.author.image} alt={c.author.name} /> : null}<AvatarFallback className={`text-xs ${getAvatarColor(c.author.name)}`}>{generateAvatar(c.author.name)}</AvatarFallback></Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap"><span className="text-sm font-medium truncate">{c.author.name}</span>{c.isBot && <Badge variant="secondary" className="bg-primary/10 text-primary px-1 py-0 text-[9px]"><BadgeCheck className="h-2.5 w-2.5" />Member</Badge>}<span className="text-[11px] text-muted-foreground">{timeAgo(c.createdAt)}</span></div>
                      <p className="text-sm leading-relaxed mt-0.5 whitespace-pre-wrap break-words">{c.content}</p>
                      <button onClick={onLike} className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-rose-500 transition-colors mt-1"><Heart className="h-3 w-3" />{c.likeCount > 0 && c.likeCount}</button>
                      {c.replies && c.replies.length > 0 && (
                        <div className="mt-2 space-y-2 ml-2">{c.replies.map((r) => (<div key={r.id} className="flex gap-2.5"><Avatar className="h-7 w-7 shrink-0">{r.author.image ? <AvatarImage src={r.author.image} alt={r.author.name} /> : null}<AvatarFallback className={`text-[10px] ${getAvatarColor(r.author.name)}`}>{generateAvatar(r.author.name)}</AvatarFallback></Avatar><div className="flex-1 min-w-0"><div className="flex items-center gap-1.5"><span className="text-xs font-medium">{r.author.name}</span>{r.isBot && <Badge variant="secondary" className="bg-primary/10 text-primary px-1 py-0 text-[9px]"><BadgeCheck className="h-2.5 w-2.5" /></Badge>}<span className="text-[10px] text-muted-foreground">{timeAgo(r.createdAt)}</span></div><p className="text-xs leading-relaxed mt-0.5">{r.content}</p></div></div>))}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!loadingComments && comments.length === 0 && <p className="text-xs text-muted-foreground text-center py-2">এখনো কোনো কমেন্ট নেই।</p>}
            <div className="flex items-end gap-2">
              <Textarea value={commentText} onChange={(e) => setCommentText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleCommentSubmit(); } }} placeholder={isAuthenticated ? "কমেন্ট লিখুন..." : "কমেন্ট করতে রেজিস্টার করুন..."} rows={1} maxLength={500} className="min-h-[36px] max-h-24 resize-none bg-muted/40 border-0 focus-visible:bg-background focus-visible:ring-1 text-sm py-1.5" />
              <Button size="icon" onClick={handleCommentSubmit} disabled={!commentText.trim()} className="h-8 w-8 shrink-0"><Send className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------- Irresistible Offer (Alex Hormozi-style brainwash) ----------------

interface OfferCard {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  accent: string;
}

function IrresistibleOfferSection({ registrationFee }: { registrationFee: number }) {
  const cards: OfferCard[] = [
    {
      icon: Sparkles,
      title: "১. Grand Slam অফার",
      body: "মাসে ২৫,০০০৳ বেতন + ১২,৫০০৳ অর্ধ-অগ্রিম + ঈদ বোনাস + যেকোনো জেলা থেকে বাড়িতে কাজ — এক প্যাকেজে এত কিছু আর কোথাও পাবেন না। যে অফার না নেওয়াই বোকামি, এটাই সেই অফার।",
      accent: "from-emerald-500/15 to-teal-500/10",
    },
    {
      icon: Target,
      title: "২. সমস্যা ও সমাধান",
      body: "চাকরি নেই, আয় নেই, আর অনলাইনে প্রতারণায় পুড়ে ক্লান্ত? আমরা শুধু কথা বলি না — উপরে হাজারো স্যালারি প্রুফ দেখুন। এটাই একমাত্র বিশ্বস্ত সমাধান যেখানে বাস্তব বেতন বাস্তব মানুষের বিকাশে যায়।",
      accent: "from-amber-500/15 to-emerald-500/10",
    },
    {
      icon: Layers,
      title: "৩. ভ্যালু স্ট্যাক — ১৩২x রিটার্ন",
      body: "মাসিক বেতন ২৫,০০০৳ + অগ্রিম ১২,৫০০৳ + ঈদ বোনাস ৫,০০০৳ + ফ্রি ট্রেনিং ২,০০০৳ + কুরিয়ার সাপোর্ট ১,০০০৳ + কমিউনিটি অ্যাক্সেস ৫০০৳ = মোট ৪৬,০০০৳ ভ্যালু। আপনি দেবেন মাত্র ৩৫০৳ রেজিস্ট্রেশন।",
      accent: "from-teal-500/15 to-emerald-500/10",
    },
    {
      icon: UserSearch,
      title: "৪. আপনিই কি স্বপ্নের কর্মী?",
      body: "বাড়িতে বসে আয় করতে চান, স্ক্যামে ধোঁকা খেয়ে ক্লান্ত, ভেতরে ভেতরে স্থিতিশীল আয় আর সম্মান চান? তাহলে আপনি ঠিক আমাদের মানুষ। পরিবারের সামনে মাথা উঁচু করে দাঁড়ানোর সুযোগ এবার সত্যিই এসেছে।",
      accent: "from-emerald-500/15 to-amber-500/10",
    },
    {
      icon: ShieldCheck,
      title: "৫. আপত্তি গুঁড়িয়ে দিন",
      body: "স্ক্যাম? — উপরে প্রমাণ। ৩৫০ কেন? — সিরিয়াস কর্মী ছাঁকাই। বেতন কি পাব? — হ্যাঁ, সরাসরি বিকাশে। কাজ কঠিন? — কলম প্যাকিং, একদম সহজ। সময় না হলে? — পুরো এক মাস, সাপোর্ট টিম সাথে।",
      accent: "from-teal-500/15 to-amber-500/10",
    },
    {
      icon: Megaphone,
      title: "৬. হুক ও হেডলাইন",
      body: "\"বাড়িতে বসে ২৫ হাজার\" · \"আজই অগ্রিম ১২,৫০০\" · \"৫০০০ ঈদ বোনাস\" · \"৩৫০ টাকায় চাকরি\" · \"কোন স্ক্যাম নয়\" · \"বিকাশে বেতন\" · \"যেকোনো জেলা\" · \"১ মাসে স্বাবলম্বী\" · \"হাজারো প্রমাণ\" · \"আজই শুরু করুন\"।",
      accent: "from-amber-500/15 to-teal-500/10",
    },
    {
      icon: Rocket,
      title: "৭. ক্লোজিং স্ক্রিপ্ট",
      body: "প্রতি টার্মে সীমিত সংখ্যক পার্সেল। আজ না করলে আগামী মাস অপেক্ষা, আর এক মাস বেকার কাটানো। কিছু না করলে কিছুই বদলাবে না। শুধু ৩৫০৳ রেজিস্টার করুন + 01351030191-এ কল করুন।",
      accent: "from-emerald-500/15 to-teal-500/10",
    },
  ];

  return (
    <section className="relative overflow-hidden py-16 bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-amber-500/10">
      <div className="absolute -top-20 -left-20 h-72 w-72 rounded-full bg-emerald-500/15 blur-3xl" />
      <div className="absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-amber-500/15 blur-3xl" />
      <div className="container relative mx-auto px-4">
        <div className="text-center mb-10">
          <Badge className="mb-3 bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30">
            <Sparkles className="h-3 w-3 mr-1" />
            অপ্রতিরোধ্য অফার
          </Badge>
          <h2 className="text-2xl md:text-4xl font-extrabold mb-3 leading-tight">
            কেন এই অফারটি <span className="gradient-text">না নেওয়াই বোকামি?</span>
          </h2>
          <p className="text-sm md:text-lg text-muted-foreground max-w-2xl mx-auto">
            প্যারেল প্যাকিং কাজে মাসে ২৫,০০০৳ + অগ্রিম + ঈদ বোনাস — ৭টি কারণে এই সুযোগ হাতছাড়া করা মানে নিজের ক্ষতি।
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {cards.map((c, i) => {
            const Icon = c.icon;
            return (
              <motion.div
                key={i}
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                <Card className={`h-full rounded-2xl ring-1 ring-emerald-500/20 border-emerald-500/10 bg-gradient-to-br ${c.accent} shadow-sm hover:shadow-xl transition-shadow`}>
                  <CardContent className="p-5">
                    <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-background/80 ring-1 ring-emerald-500/20 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base md:text-lg font-bold mb-2 leading-snug">{c.title}</h3>
                    <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">{c.body}</p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Trust line */}
        <div className="mt-8 text-center">
          <button
            onClick={() => navigateTo("salary-proof")}
            className="inline-flex items-center gap-1.5 rounded-full bg-background/80 px-4 py-2 text-xs md:text-sm font-medium text-emerald-700 dark:text-emerald-400 ring-1 ring-emerald-500/30 hover:bg-emerald-500/10 transition-colors"
          >
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            হাজারো কর্মী ইতিমধ্যে বেতন পেয়েছে — স্যালারি প্রুফ দেখুন উপরে
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* CTAs */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            size="lg"
            onClick={() => navigateTo("how-it-works")}
            className="h-14 px-8 text-base sm:text-lg font-bold shadow-xl shadow-amber-500/30 bg-gradient-to-r from-amber-500 to-emerald-500 hover:from-amber-600 hover:to-emerald-600 text-white border-0"
          >
            <Zap className="mr-2 h-5 w-5" />
            <span suppressHydrationWarning>এখনই রেজিস্টার করুন — মাত্র {formatBDT(registrationFee)}</span>
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigateTo("contact")}
            className="h-14 px-8 text-base font-semibold border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
          >
            <Phone className="mr-2 h-5 w-5" />
            যোগাযোগ করুন: 01351030191
          </Button>
        </div>
      </div>
    </section>
  );
}
