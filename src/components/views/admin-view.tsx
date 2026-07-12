"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Bot,
  Wallet,
  Bell,
  Video,
  ShieldAlert,
  BrainCircuit,
  Settings,
  ScrollText,
  ServerCog,
  ShieldX,
  Home,
  Search,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  GripVertical,
  Images,
  ImagePlus,
  Link2,
  Loader2,
  ClipboardList,
  RefreshCw,
  RotateCcw,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  CircleDot,
  Activity,
  PlayCircle,
  Youtube,
  LayoutList,
  Contact,
  MessageCircle,
  Send,
  Phone,
  Mail,
  Eye,
  KeyRound,
  Star,
  Quote,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { ApiKeysTab } from "@/components/admin/api-keys-tab";
import { navigateTo } from "@/lib/store";
import { formatBDT, formatDate, timeAgo, generateAvatar, getAvatarColor } from "@/lib/format";
import { DISTRICTS } from "@/lib/constants";

// ============================================================
// Types
// ============================================================

type AdminTab =
  | "dashboard"
  | "applications"
  | "users"
  | "posts"
  | "bots"
  | "salary"
  | "salary-notifications"
  | "videos"
  | "home-sections"
  | "contact-methods"
  | "team"
  | "testimonials"
  | "bad-words"
  | "api-keys"
  | "ai-settings"
  | "settings"
  | "cron-logs"
  | "system";

interface DashboardStats {
  users: Record<string, number>;
  totalUsers: number;
  totalPosts: number;
  pendingPosts: number;
  totalBotUsers: number;
  totalSalaryPaid: number;
  totalReports: number;
  pendingReports: number;
  recentActivity: Array<{
    id: string;
    action: string;
    entity: string | null;
    entityId: string | null;
    createdAt: string;
    user: { id: string; name: string | null; image: string | null } | null;
  }>;
  recentCronLogs: Array<{
    id: string;
    jobName: string;
    status: string;
    message: string | null;
    duration: number | null;
    createdAt: string;
    botUser: { id: string; name: string } | null;
  }>;
  postsOverTime: Array<{ date: string; label: string; posts: number; pending: number; published: number }>;
}

interface AdminUser {
  id: string;
  email: string;
  name: string | null;
  role: string;
  image: string | null;
  phone: string | null;
  district: string | null;
  isBanned: boolean;
  isBot: boolean;
  createdAt: string;
  _count: { posts: number };
}

interface AdminPost {
  id: string;
  content: string;
  status: string;
  isBotPost: boolean;
  likeCount: number;
  commentCount: number;
  reportCount: number;
  createdAt: string;
  author: { id: string; name: string | null; image: string | null; district: string | null; isBot: boolean; role: string };
  botUser: { id: string; name: string; image: string | null } | null;
  images: { id: string; imageUrl: string; altText: string | null }[];
  _count: { comments: number; likes: number; reports: number };
}

interface AdminBot {
  id: string;
  name: string;
  image: string | null;
  address: string | null;
  district: string | null;
  salary: number;
  salaryDate: string | null;
  bio: string | null;
  geminiPrompt: string;
  isActive: boolean;
  postCount: number;
  createdAt: string;
  _count: { botPosts: number; bloggerSources: number; cronLogs: number };
}

interface SalaryEntry {
  id: string;
  name: string;
  address: string;
  district: string | null;
  salary: number;
  date: string;
  isActive: boolean;
  createdAt: string;
  user: { id: string; name: string | null; email: string } | null;
}

interface SalaryNotification {
  id: string;
  name: string;
  address: string;
  salary: number;
  isActive: boolean;
  createdAt: string;
}

interface AdminVideo {
  id: string;
  url: string;
  videoId: string;
  title: string;
  description: string | null;
  thumbnail: string;
  category: string | null;
  views: number;
  isActive: boolean;
  createdAt: string;
}

interface BadWord {
  id: string;
  word: string;
  language: string;
  pattern: string | null;
  isActive: boolean;
  createdAt: string;
}

interface AiSettings {
  id: string;
  geminiApiKey: string;
  defaultTemp: number;
  safetyEnabled: boolean;
  maxTokens: number;
  textPostPrompt: string;
  photoPostPrompt: string;
  autoReplyPrompt: string;
  fallbackPrompt: string;
  replyTone: string;
  replyMaxLength: number;
  replyAllowedStyles: string;
  replyForbiddenStyles: string;
  replyContext: string;
  replyIntervalHours: number;
  autoReplyEnabled: boolean;
  isActive: boolean;
}

interface CronLog {
  id: string;
  jobName: string;
  status: string;
  message: string | null;
  duration: number | null;
  createdAt: string;
  botUser: { id: string; name: string } | null;
}

// ============================================================
// Helpers
// ============================================================

const CRON_SECRET = "parcelwork-cron-secret";

async function api<T = unknown>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data as { error?: string }).error || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PUBLISHED: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400",
    PENDING: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
    REJECTED: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400",
    ARCHIVED: "bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-400",
    SUCCESS: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400",
    FAILED: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400",
    RUNNING: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-400",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${styles[status] || "bg-muted text-muted-foreground"}`}>
      {status}
    </span>
  );
}

function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    ADMIN: "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400",
    MODERATOR: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400",
    USER: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400",
    BOT: "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-400",
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${styles[role] || "bg-muted text-muted-foreground"}`}>
      {role}
    </span>
  );
}

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-2 mt-4">
      <Button
        variant="outline"
        size="sm"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeft className="h-4 w-4" /> Prev
      </Button>
      <span className="text-sm text-muted-foreground">
        Page {page} of {totalPages}
      </span>
      <Button
        variant="outline"
        size="sm"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next <ChevronRight className="h-4 w-4" />
      </Button>
    </div>
  );
}

function EmptyState({ message, icon }: { message: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
      {icon ?? <CircleDot className="h-6 w-6 opacity-50" />}
      <p className="text-sm">{message}</p>
    </div>
  );
}

function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" />
      <span className="text-sm">{message}</span>
    </div>
  );
}

// Bengali numeral + month formatter for salary dates.
// Returns "১৫ জুলাই" (or "১৫ জুলাই ২০২৪" with year).
const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
const BN_MONTHS = [
  "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
  "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর",
];

function toBengaliNumber(n: number): string {
  return String(n).split("").map((c) => (/[0-9]/.test(c) ? BN_DIGITS[Number(c)] : c)).join("");
}

function formatBengaliDate(date: string | Date | null, opts?: { withYear?: boolean }): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "—";
  const day = toBengaliNumber(d.getDate());
  const month = BN_MONTHS[d.getMonth()];
  if (opts?.withYear) return `${day} ${month} ${toBengaliNumber(d.getFullYear())}`;
  return `${day} ${month}`;
}

// Format a Date/string as YYYY-MM-DD for <input type="date">.
function toDateInputValue(date: string | Date | null): string {
  if (!date) return "";
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

// ============================================================
// Navigation items
// ============================================================

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ElementType; adminOnly?: boolean }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "applications", label: "Applications", icon: ClipboardList },
  { id: "users", label: "Users", icon: Users },
  { id: "posts", label: "Community Posts", icon: MessageSquare },
  { id: "bots", label: "Bot Users", icon: Bot },
  { id: "salary", label: "Salary Management", icon: Wallet },
  { id: "salary-notifications", label: "Salary Notifications", icon: Bell },
  { id: "videos", label: "Video Gallery", icon: Video },
  { id: "home-sections", label: "Home Sections", icon: LayoutList },
  { id: "contact-methods", label: "Contact Methods", icon: Contact },
  { id: "team", label: "Team Members", icon: Users },
  { id: "testimonials", label: "Testimonials", icon: Star },
  { id: "bad-words", label: "Bad Words", icon: ShieldAlert },
  { id: "api-keys", label: "API Keys", icon: KeyRound, adminOnly: true },
  { id: "ai-settings", label: "AI Settings", icon: BrainCircuit, adminOnly: true },
  { id: "settings", label: "Site Settings", icon: Settings },
  { id: "cron-logs", label: "Cron Logs", icon: ScrollText },
  { id: "system", label: "System Info", icon: ServerCog, adminOnly: true },
];

// ============================================================
// MAIN COMPONENT
// ============================================================

export function AdminView() {
  const { data: session, status } = useSession();
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const role = session?.user?.role;
  const isStaff = role === "ADMIN" || role === "MODERATOR";
  const isAdmin = role === "ADMIN";

  // Filter nav items by role
  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin),
    [isAdmin]
  );

  // Derive the effective tab: if current tab is admin-only and user isn't admin, fall back
  const activeTabItem = NAV_ITEMS.find((i) => i.id === activeTab);
  const effectiveTab: AdminTab =
    activeTabItem && (!activeTabItem.adminOnly || isAdmin)
      ? activeTab
      : "dashboard";

  if (status === "loading") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!session || !isStaff) {
    return <AccessDenied />;
  }

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              className="md:hidden"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
            >
              <LayoutDashboard className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ShieldAlert className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold leading-none">Admin Console</p>
                <p className="text-xs text-muted-foreground">ParcelWork BD</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <RoleBadge role={role || "USER"} />
            <Avatar className="h-7 w-7">
              <AvatarImage src={session.user.image || undefined} alt={session.user.name || "user"} />
              <AvatarFallback className="text-xs">
                {session.user.name ? generateAvatar(session.user.name) : "U"}
              </AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      <div className="container mx-auto flex gap-4 px-4 py-4">
        {/* Desktop sidebar */}
        <aside className="hidden md:flex w-60 shrink-0 flex-col">
          <nav className="sticky top-[4.5rem] flex flex-col gap-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const active = effectiveTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
            <Separator className="my-2" />
            <button
              onClick={() => navigateTo("home")}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Home className="h-4 w-4" />
              Back to Site
            </button>
          </nav>
        </aside>

        {/* Mobile drawer */}
        <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <SheetContent side="left" className="w-64 p-0">
            <SheetHeader className="px-4 pt-4">
              <SheetTitle className="text-left">Navigation</SheetTitle>
            </SheetHeader>
            <nav className="flex flex-col gap-1 px-3 pb-6">
              {visibleNav.map((item) => {
                const Icon = item.icon;
                const active = effectiveTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
              <Separator className="my-2" />
              <button
                onClick={() => navigateTo("home")}
                className="flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Home className="h-4 w-4" />
                Back to Site
              </button>
            </nav>
          </SheetContent>
        </Sheet>

        {/* Main content */}
        <main className="flex-1 min-w-0">
          {effectiveTab === "dashboard" && <DashboardTab />}
          {effectiveTab === "applications" && <ApplicationsTab />}
          {effectiveTab === "users" && <UsersTab isAdmin={isAdmin} />}
          {effectiveTab === "posts" && <PostsTab />}
          {effectiveTab === "bots" && <BotsTab />}
          {effectiveTab === "salary" && <SalaryTab />}
          {effectiveTab === "salary-notifications" && <SalaryNotificationsTab />}
          {effectiveTab === "videos" && <VideosTab />}
          {effectiveTab === "home-sections" && <HomeSectionsTab />}
          {effectiveTab === "contact-methods" && <ContactMethodsTab />}
          {effectiveTab === "team" && <TeamTab />}
          {effectiveTab === "testimonials" && <TestimonialsTab />}
          {effectiveTab === "bad-words" && <BadWordsTab />}
          {effectiveTab === "api-keys" && isAdmin && <ApiKeysTab />}
          {effectiveTab === "ai-settings" && isAdmin && <AiSettingsTab />}
          {effectiveTab === "settings" && <SiteSettingsTab />}
          {effectiveTab === "cron-logs" && <CronLogsTab />}
          {effectiveTab === "system" && isAdmin && <SystemTab />}
        </main>
      </div>
    </div>
  );
}

// ============================================================
// Access Denied
// ============================================================

function AccessDenied() {
  return (
    <div className="container mx-auto flex min-h-[60vh] items-center justify-center px-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-950">
            <ShieldX className="h-7 w-7 text-rose-600 dark:text-rose-400" />
          </div>
          <CardTitle className="text-xl">Access Denied</CardTitle>
          <CardDescription>
            You don&apos;t have permission to view the admin console.
            This area is restricted to administrators and moderators.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button onClick={() => navigateTo("home")}>
            <Home className="h-4 w-4 mr-2" /> Go Home
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// APPLICATIONS TAB — registration applications from the How It Works form
// ============================================================

interface Application {
  id: string;
  createdAt: string;
  userId: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    phone: string | null;
    role: string;
    image: string | null;
    isBanned: boolean;
    isApproved: boolean;
    district: string | null;
    address: string | null;
    bio: string | null;
    createdAt: string;
  } | null;
  details: {
    name?: string;
    phone?: string;
    village?: string;
    thana?: string;
    district?: string;
    photoUrl?: string;
    voterIdUrl?: string;
    transactionId?: string;
    paymentScreenshotUrl?: string;
    address?: string;
    raw?: string;
  };
}

function ApplicationsTab() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Application | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ applications: Application[] }>("/api/admin/applications");
      setApplications(data.applications || []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load applications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString("bn-BD", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const handleApprove = async (appId: string) => {
    setActionLoading(appId + "-approve");
    try {
      await api(`/api/admin/applications/${appId}/approve`, { method: "POST" });
      toast.success("আবেদন অনুমোদিত হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "অনুমোদন ব্যর্থ");
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (appId: string) => {
    if (!confirm("এই আবেদন প্রত্যাখ্যান করতে চান? ইউজার লগইন করতে পারবে না।")) return;
    setActionLoading(appId + "-reject");
    try {
      await api(`/api/admin/applications/${appId}/reject`, { method: "POST" });
      toast.success("আবেদন প্রত্যাখ্যাত হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "প্রত্যাখ্যান ব্যর্থ");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) return <LoadingState message="আবেদন লোড হচ্ছে..." />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-primary" /> আবেদন তালিকা
          </h1>
          <p className="text-sm text-muted-foreground">
            How It Works পেজের আবেদন ফর্ম থেকে আসা সব রেজিস্ট্রেশন আবেদন — অনুমোদন করলে ইউজার লগইন করতে পারবে
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4 mr-1" /> রিফ্রেশ
        </Button>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          message="কোনো আবেদন নেই"
          icon={<ClipboardList className="h-12 w-12 mx-auto text-muted-foreground" />}
        />
      ) : (
        <div className="space-y-3">
          {applications.map((app) => {
            const isApproved = app.user?.isApproved;
            const isBanned = app.user?.isBanned;
            const isPending = !isApproved && !isBanned;
            return (
              <Card key={app.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-base">{app.details.name || app.user?.name || "—"}</span>
                        {isPending && (
                          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[10px]">
                            ⏳ অপেক্ষমাণ
                          </Badge>
                        )}
                        {isApproved && (
                          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px]">
                            ✓ অনুমোদিত
                          </Badge>
                        )}
                        {isBanned && (
                          <Badge variant="destructive" className="text-[10px]">
                            ✗ প্রত্যাখ্যাত
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground space-y-0.5">
                        <p>📞 {app.details.phone || app.user?.phone || "—"}</p>
                        <p>📍 {app.details.village ? `${app.details.village}, ` : ""}{app.details.thana ? `${app.details.thana}, ` : ""}{app.details.district || app.user?.district || "—"}</p>
                        {app.details.transactionId && (
                          <p>💳 TrxID: <span className="font-mono font-semibold text-foreground">{app.details.transactionId}</span></p>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground/70">{formatTime(app.createdAt)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <div className="flex items-center gap-2">
                        {app.details.photoUrl && (
                          <img
                            src={app.details.photoUrl}
                            alt="ছবি"
                            className="h-12 w-12 rounded-lg object-cover ring-1 ring-border"
                          />
                        )}
                        <Button size="sm" variant="outline" onClick={() => setSelected(app)}>
                          বিস্তারিত
                        </Button>
                      </div>
                      {isPending && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white h-8"
                            disabled={actionLoading === app.id + "-approve"}
                            onClick={() => handleApprove(app.id)}
                          >
                            {actionLoading === app.id + "-approve" ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <><Check className="h-3.5 w-3.5 mr-1" /> অনুমোদন</>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8"
                            disabled={actionLoading === app.id + "-reject"}
                            onClick={() => handleReject(app.id)}
                          >
                            {actionLoading === app.id + "-reject" ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <><X className="h-3.5 w-3.5 mr-1" /> প্রত্যাখ্যান</>
                            )}
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detail Dialog */}
      {selected && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-background rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-background border-b p-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">আবেদন বিস্তারিত</h2>
              <Button variant="ghost" size="icon" onClick={() => setSelected(null)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">নাম:</span> <span className="font-medium">{selected.details.name || selected.user?.name || "—"}</span></div>
                <div><span className="text-muted-foreground">ফোন:</span> <span className="font-medium">{selected.details.phone || selected.user?.phone || "—"}</span></div>
                <div><span className="text-muted-foreground">গ্রাম:</span> <span className="font-medium">{selected.details.village || "—"}</span></div>
                <div><span className="text-muted-foreground">থানা:</span> <span className="font-medium">{selected.details.thana || "—"}</span></div>
                <div><span className="text-muted-foreground">জেলা:</span> <span className="font-medium">{selected.details.district || selected.user?.district || "—"}</span></div>
                <div><span className="text-muted-foreground">ঠিকানা:</span> <span className="font-medium">{selected.details.address || selected.user?.address || "—"}</span></div>
                <div><span className="text-muted-foreground">TrxID:</span> <span className="font-mono font-semibold">{selected.details.transactionId || "—"}</span></div>
                <div><span className="text-muted-foreground">আবেদন তারিখ:</span> <span className="font-medium">{formatTime(selected.createdAt)}</span></div>
                {selected.user && (
                  <>
                    <div><span className="text-muted-foreground">ইউজার আইডি:</span> <span className="font-mono text-xs">{selected.user.id}</span></div>
                    <div><span className="text-muted-foreground">রোল:</span> <span className="font-medium">{selected.user.role}</span></div>
                    <div><span className="text-muted-foreground">ব্যান:</span> <span className="font-medium">{selected.user.isBanned ? "হ্যাঁ" : "না"}</span></div>
                  </>
                )}
              </div>

              {/* Photos */}
              <div className="grid grid-cols-2 gap-3">
                {selected.details.photoUrl && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">পাসপোর্ট ছবি</p>
                    <img src={selected.details.photoUrl} alt="পাসপোর্ট ছবি" className="w-full rounded-lg ring-1 ring-border" />
                  </div>
                )}
                {selected.details.voterIdUrl && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">ভোটার আইডি ছবি</p>
                    <img src={selected.details.voterIdUrl} alt="ভোটার আইডি" className="w-full rounded-lg ring-1 ring-border" />
                  </div>
                )}
                {selected.details.paymentScreenshotUrl && (
                  <div className="col-span-2">
                    <p className="text-xs text-muted-foreground mb-1">পেমেন্ট স্ক্রিনশট</p>
                    <img src={selected.details.paymentScreenshotUrl} alt="পেমেন্ট স্ক্রিনশট" className="w-full max-w-md rounded-lg ring-1 ring-border" />
                  </div>
                )}
              </div>

              {/* Voter ID from bio (legacy) */}
              {selected.user?.bio && selected.user.bio.startsWith("voterIdUrl:") && (
                <div>
                  <p className="text-xs text-muted-foreground mb-1">ভোটার আইডি (bio থেকে)</p>
                  <img src={selected.user.bio.replace("voterIdUrl:", "")} alt="ভোটার আইডি" className="w-full max-w-md rounded-lg ring-1 ring-border" />
                </div>
              )}

              {/* Approve / Reject actions in dialog */}
              <div className="sticky bottom-0 bg-background border-t pt-3 flex gap-2">
                {!selected.user?.isApproved && !selected.user?.isBanned && (
                  <>
                    <Button
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                      disabled={actionLoading === selected.id + "-approve"}
                      onClick={() => { handleApprove(selected.id); }}
                    >
                      {actionLoading === selected.id + "-approve" ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      ) : (
                        <Check className="h-4 w-4 mr-1" />
                      )}
                      অনুমোদন করুন
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1"
                      disabled={actionLoading === selected.id + "-reject"}
                      onClick={() => { handleReject(selected.id); }}
                    >
                      {actionLoading === selected.id + "-reject" ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-1" />
                      ) : (
                        <X className="h-4 w-4 mr-1" />
                      )}
                      প্রত্যাখ্যান করুন
                    </Button>
                  </>
                )}
                {selected.user?.isApproved && (
                  <div className="flex-1 text-center text-emerald-600 font-semibold py-2">✓ এই আবেদন অনুমোদিত</div>
                )}
                {selected.user?.isBanned && (
                  <div className="flex-1 text-center text-destructive font-semibold py-2">✗ এই আবেদন প্রত্যাখ্যাত</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// DASHBOARD TAB
// ============================================================

function DashboardTab() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<DashboardStats>("/api/admin/dashboard");
      setStats(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState message="Loading dashboard..." />;
  if (!stats) return <EmptyState message="No data available" />;

  const statCards = [
    { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-950" },
    { label: "Total Posts", value: stats.totalPosts, icon: MessageSquare, color: "text-teal-600 bg-teal-100 dark:bg-teal-950" },
    { label: "Pending Posts", value: stats.pendingPosts, icon: AlertTriangle, color: "text-amber-600 bg-amber-100 dark:bg-amber-950" },
    { label: "Bot Users", value: stats.totalBotUsers, icon: Bot, color: "text-cyan-600 bg-cyan-100 dark:bg-cyan-950" },
    { label: "Salary Paid", value: formatBDT(stats.totalSalaryPaid), icon: Wallet, color: "text-green-600 bg-green-100 dark:bg-green-950" },
    { label: "Reports", value: stats.totalReports, icon: ShieldAlert, color: "text-rose-600 bg-rose-100 dark:bg-rose-950" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Overview of platform activity</p>
        </div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4 mr-2" /> Refresh
        </Button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {statCards.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="overflow-hidden">
              <CardContent className="p-4">
                <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg ${s.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-xl font-bold tracking-tight truncate">{s.value}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Users by role + Pending reports */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Users by Role</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(stats.users).map(([role, count]) => (
              <div key={role} className="flex items-center justify-between">
                <RoleBadge role={role} />
                <span className="text-sm font-semibold">{count}</span>
              </div>
            ))}
            <Separator className="my-2" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Pending Reports</span>
              <Badge variant="destructive">{stats.pendingReports}</Badge>
            </div>
          </CardContent>
        </Card>

        {/* Posts over time chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Posts Over Last 7 Days
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.postsOverTime}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="hsl(var(--muted-foreground))" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--background))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Bar dataKey="published" stackId="a" name="Published" fill="#10b981" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="pending" stackId="a" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent activity + Cron logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" /> Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] pr-4">
              {stats.recentActivity.length === 0 ? (
                <EmptyState message="No recent activity" />
              ) : (
                <ul className="space-y-3">
                  {stats.recentActivity.map((a) => (
                    <li key={a.id} className="flex items-start gap-3">
                      <Avatar className="h-7 w-7 mt-0.5">
                        <AvatarImage src={a.user?.image || undefined} alt={a.user?.name || "user"} />
                        <AvatarFallback className={`text-xs text-white ${a.user?.name ? getAvatarColor(a.user.name) : "bg-muted"}`}>
                          {a.user?.name ? generateAvatar(a.user.name) : "?"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">
                          <span className="font-medium">{a.user?.name || "Unknown"}</span>{" "}
                          <span className="text-muted-foreground">{a.action.replace(/_/g, " ").toLowerCase()}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {a.entity && <span>{a.entity}</span>} · {timeAgo(a.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-primary" /> Recent Cron Logs
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[300px] pr-4">
              {stats.recentCronLogs.length === 0 ? (
                <EmptyState message="No cron activity yet" />
              ) : (
                <ul className="space-y-3">
                  {stats.recentCronLogs.map((c) => (
                    <li key={c.id} className="rounded-md border p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium">{c.jobName.replace(/_/g, " ")}</span>
                        <StatusBadge status={c.status} />
                      </div>
                      {c.botUser && (
                        <p className="text-xs text-muted-foreground mt-1">Bot: {c.botUser.name}</p>
                      )}
                      {c.message && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{c.message}</p>
                      )}
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {timeAgo(c.createdAt)}
                        {c.duration !== null && ` · ${c.duration}ms`}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============================================================
// USERS TAB
// ============================================================

function UsersTab({ isAdmin }: { isAdmin: boolean }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        role: roleFilter,
        search,
      });
      const data = await api<{ users: AdminUser[]; total: number; totalPages: number }>(
        `/api/admin/users?${params}`
      );
      setUsers(data.users);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, search]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const handleRoleChange = async (id: string, role: string) => {
    setUpdating(id);
    try {
      await api("/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({ id, role }),
      });
      toast.success("Role updated");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update role");
    } finally {
      setUpdating(null);
    }
  };

  const handleBanToggle = async (user: AdminUser) => {
    setUpdating(user.id);
    try {
      await api("/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({ id: user.id, isBanned: !user.isBanned }),
      });
      toast.success(user.isBanned ? "User unbanned" : "User banned");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update ban status");
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">{total} total users</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="pl-8 w-64"
            />
          </div>
          <Select value={roleFilter} onValueChange={(v) => { setRoleFilter(v); setPage(1); }}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="ADMIN">Admin</SelectItem>
              <SelectItem value="MODERATOR">Moderator</SelectItem>
              <SelectItem value="USER">User</SelectItem>
              <SelectItem value="BOT">Bot</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingState message="Loading users..." />
          ) : users.length === 0 ? (
            <EmptyState message="No users found" />
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>District</TableHead>
                      <TableHead className="text-center">Posts</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell>
                          <div className="flex items-center gap-2.5">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={u.image || undefined} alt={u.name || "user"} />
                              <AvatarFallback className={`text-xs text-white ${u.name ? getAvatarColor(u.name) : "bg-muted"}`}>
                                {u.name ? generateAvatar(u.name) : "U"}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">
                                {u.name || "—"}
                                {u.isBanned && <Badge variant="destructive" className="ml-2 text-[10px] py-0">BANNED</Badge>}
                              </p>
                              <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {isAdmin ? (
                            <Select
                              value={u.role}
                              onValueChange={(r) => handleRoleChange(u.id, r)}
                              disabled={updating === u.id}
                            >
                              <SelectTrigger className="h-7 w-32 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="ADMIN">Admin</SelectItem>
                                <SelectItem value="MODERATOR">Moderator</SelectItem>
                                <SelectItem value="USER">User</SelectItem>
                                <SelectItem value="BOT">Bot</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <RoleBadge role={u.role} />
                          )}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{u.district || "—"}</TableCell>
                        <TableCell className="text-center text-sm">{u._count.posts}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant={u.isBanned ? "outline" : "destructive"}
                            size="sm"
                            disabled={updating === u.id || u.role === "ADMIN"}
                            onClick={() => handleBanToggle(u)}
                          >
                            {updating === u.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : u.isBanned ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <X className="h-3.5 w-3.5" />
                            )}
                            <span className="ml-1">{u.isBanned ? "Unban" : "Ban"}</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="p-4 border-t">
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// POSTS MODERATION TAB
// ============================================================

function PostsTab() {
  const [posts, setPosts] = useState<AdminPost[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("PENDING");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [expandedPost, setExpandedPost] = useState<string | null>(null);
  const [comments, setComments] = useState<Record<string, Array<{ id: string; content: string; isBot: boolean; author: { name: string | null }; createdAt: string; parentId: string | null }>>>({});
  const [loadingComments, setLoadingComments] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
        status: statusFilter,
      });
      const data = await api<{ posts: AdminPost[]; total: number; totalPages: number }>(
        `/api/admin/posts?${params}`
      );
      setPosts(data.posts);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load posts");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (id: string, status: string) => {
    setUpdating(id);
    try {
      await api("/api/admin/posts", {
        method: "PATCH",
        body: JSON.stringify({ id, status }),
      });
      toast.success(`Post ${status.toLowerCase()}`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update post");
    } finally {
      setUpdating(null);
    }
  };

  const handleDeletePost = async (id: string) => {
    if (!confirm("এই পোস্টটি স্থায়ীভাবে মুছে ফেলা হবে। এর সব কমেন্ট, লাইক, ছবিও মুছে যাবে। নিশ্চিত?")) return;
    setUpdating(id);
    try {
      await api("/api/admin/posts", {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      toast.success("পোস্ট মুছে ফেলা হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete post");
    } finally {
      setUpdating(null);
    }
  };

  const handleDeleteComment = async (commentId: string, postId: string) => {
    if (!confirm("এই কমেন্টটি মুছে ফেলা হবে। নিশ্চিত?")) return;
    setUpdating(`comment-${commentId}`);
    try {
      await api("/api/admin/posts", {
        method: "DELETE",
        body: JSON.stringify({ commentId, postId }),
      });
      toast.success("কমেন্ট মুছে ফেলা হয়েছে");
      // Remove from local state
      setComments((prev) => ({
        ...prev,
        [postId]: (prev[postId] || []).filter((c) => c.id !== commentId),
      }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete comment");
    } finally {
      setUpdating(null);
    }
  };

  const loadComments = async (postId: string) => {
    setLoadingComments(postId);
    try {
      const res = await fetch(`/api/community/posts/${postId}/comments?limit=100`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      // Flatten top-level + replies
      const flat: Array<{ id: string; content: string; isBot: boolean; author: { name: string | null }; createdAt: string; parentId: string | null }> = [];
      data.forEach((c: { id: string; content: string; isBot: boolean; author: { name: string | null }; createdAt: string; parentId: string | null; replies?: Array<{ id: string; content: string; isBot: boolean; author: { name: string | null }; createdAt: string; parentId: string | null }> }) => {
        flat.push({ id: c.id, content: c.content, isBot: c.isBot, author: c.author, createdAt: c.createdAt, parentId: c.parentId });
        if (c.replies) {
          c.replies.forEach((r) => flat.push({ id: r.id, content: r.content, isBot: r.isBot, author: r.author, createdAt: r.createdAt, parentId: r.parentId }));
        }
      });
      setComments((prev) => ({ ...prev, [postId]: flat }));
    } catch {
      toast.error("কমেন্ট লোড করা যায়নি");
    } finally {
      setLoadingComments(null);
    }
  };

  const toggleComments = (postId: string) => {
    if (expandedPost === postId) {
      setExpandedPost(null);
    } else {
      setExpandedPost(postId);
      if (!comments[postId]) {
        loadComments(postId);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Community Posts</h1>
          <p className="text-sm text-muted-foreground">{total} posts</p>
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="PENDING">Pending</SelectItem>
            <SelectItem value="PUBLISHED">Published</SelectItem>
            <SelectItem value="REJECTED">Rejected</SelectItem>
            <SelectItem value="ARCHIVED">Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <Card>
          <CardContent className="p-0">
            <LoadingState message="Loading posts..." />
          </CardContent>
        </Card>
      ) : posts.length === 0 ? (
        <Card>
          <CardContent className="p-0">
            <EmptyState message="No posts in this view" icon={<MessageSquare className="h-6 w-6 opacity-50" />} />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {posts.map((p) => (
            <Card
              key={p.id}
              className={p.status === "PENDING" ? "border-amber-300 bg-amber-50/50 dark:bg-amber-950/10 dark:border-amber-900" : ""}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarImage src={p.author.image || p.botUser?.image || undefined} alt={p.author.name || "user"} />
                      <AvatarFallback className={`text-xs text-white ${(p.author.name || p.botUser?.name) ? getAvatarColor(p.author.name || p.botUser?.name || "B") : "bg-muted"}`}>
                        {(p.author.name || p.botUser?.name) ? generateAvatar(p.author.name || p.botUser?.name || "B") : "B"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="text-sm font-medium">{p.author.name || p.botUser?.name || "Unknown"}</span>
                        {p.isBotPost && <Badge variant="secondary" className="text-[10px]">BOT</Badge>}
                        <StatusBadge status={p.status} />
                        <span className="text-xs text-muted-foreground">{timeAgo(p.createdAt)}</span>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-3 whitespace-pre-wrap break-words">
                        {p.content}
                      </p>
                      {p.images.length > 0 && (
                        <div className="mt-2 flex gap-2 flex-wrap">
                          {p.images.slice(0, 4).map((img) => (
                            <img
                              key={img.id}
                              src={img.imageUrl}
                              alt={img.altText || ""}
                              loading="lazy"
                              className="h-14 w-14 rounded-md object-cover border"
                            />
                          ))}
                        </div>
                      )}
                      <div className="mt-2 flex gap-3 text-xs text-muted-foreground">
                        <span>♥ {p._count.likes}</span>
                        <span>💬 {p._count.comments}</span>
                        <span className={p._count.reports > 0 ? "text-rose-600 font-medium" : ""}>
                          ⚠ {p._count.reports} reports
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    {p.status !== "PUBLISHED" && (
                      <Button
                        size="sm"
                        variant="default"
                        className="bg-emerald-600 hover:bg-emerald-700"
                        disabled={updating === p.id}
                        onClick={() => handleStatusChange(p.id, "PUBLISHED")}
                      >
                        <Check className="h-3.5 w-3.5" /> Approve
                      </Button>
                    )}
                    {p.status !== "REJECTED" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="border-rose-300 text-rose-600 hover:bg-rose-50"
                        disabled={updating === p.id}
                        onClick={() => handleStatusChange(p.id, "REJECTED")}
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </Button>
                    )}
                    {p.status !== "ARCHIVED" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={updating === p.id}
                        onClick={() => handleStatusChange(p.id, "ARCHIVED")}
                      >
                        Archive
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={updating === p.id}
                      onClick={() => handleDeletePost(p.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> ডিলিট
                    </Button>
                  </div>
                </div>

                {/* View Comments toggle */}
                {p._count.comments > 0 && (
                  <div className="mt-3 pt-3 border-t border-border/60">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs h-7"
                      onClick={() => toggleComments(p.id)}
                    >
                      <MessageSquare className="h-3 w-3 mr-1" />
                      {expandedPost === p.id ? "কমেন্ট লুকান" : `কমেন্ট দেখুন (${p._count.comments})`}
                    </Button>

                    {expandedPost === p.id && (
                      <div className="mt-2 space-y-2">
                        {loadingComments === p.id ? (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
                            <Loader2 className="h-3 w-3 animate-spin" /> লোড হচ্ছে...
                          </div>
                        ) : (comments[p.id] || []).length === 0 ? (
                          <p className="text-xs text-muted-foreground py-1">কোনো কমেন্ট নেই</p>
                        ) : (
                          (comments[p.id] || []).map((c) => (
                            <div
                              key={c.id}
                              className={`flex items-start gap-2 rounded-md border p-2 ${c.parentId ? "ml-4 bg-muted/30 border-border/40" : "bg-card border-border/60"}`}
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-medium">{c.author?.name || "Unknown"}</span>
                                  {c.isBot && <Badge variant="secondary" className="text-[8px] px-1 py-0">BOT</Badge>}
                                  {c.parentId && <span className="text-[9px] text-muted-foreground">↳ রিপ্লাই</span>}
                                  <span className="text-[9px] text-muted-foreground">{timeAgo(c.createdAt)}</span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{c.content}</p>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 px-1.5 text-rose-600 hover:bg-rose-50"
                                disabled={updating === `comment-${c.id}`}
                                onClick={() => handleDeleteComment(c.id, p.id)}
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          <Pagination page={page} totalPages={totalPages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}

// ============================================================
// BOT USERS TAB
// ============================================================

function BotsTab() {
  const [bots, setBots] = useState<AdminBot[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminBot | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [photoBot, setPhotoBot] = useState<AdminBot | null>(null);
  const [autoSalaryRunning, setAutoSalaryRunning] = useState(false);
  const [autoSalaryEnabled, setAutoSalaryEnabled] = useState(false);
  const [autoSalaryToggling, setAutoSalaryToggling] = useState(false);
  const [masterSecret, setMasterSecret] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ bots: AdminBot[] }>("/api/admin/bots");
      setBots(data.bots);
      // Fetch the auto_salary_enabled setting
      try {
        const settingsData = await api<{ settings: Record<string, { value: string; type: string }> }>("/api/admin/settings");
        setAutoSalaryEnabled(settingsData.settings?.auto_salary_enabled?.value === "true");
      } catch { /* ignore */ }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load bots");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // When auto-salary is ON, auto-run the API once on mount to process
  // any due entries (so salary entries appear without manual trigger).
  // (Moved below getMasterSecret definition to avoid TDZ error.)

  // Lazily fetch the master cron secret (only once, when first needed).
  const getMasterSecret = useCallback(async (): Promise<string | null> => {
    if (masterSecret) return masterSecret;
    try {
      const data = await api<{ masterSecret?: string }>("/api/admin/api-dashboard");
      const s = data.masterSecret || null;
      if (s) setMasterSecret(s);
      return s;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load API dashboard");
      return null;
    }
  }, [masterSecret]);

  // When auto-salary is ON, auto-run the API once to process due entries.
  useEffect(() => {
    if (!autoSalaryEnabled) return;
    (async () => {
      const secret = await getMasterSecret();
      if (!secret) return;
      try {
        await api("/api/bot/auto-salary-entries", {
          method: "POST",
          body: JSON.stringify({ secret }),
        });
      } catch { /* silent */ }
    })();
  }, [autoSalaryEnabled, getMasterSecret]);

  const handleToggleAutoSalary = async (enabled: boolean) => {
    setAutoSalaryToggling(true);
    try {
      await api("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ key: "auto_salary_enabled", value: enabled ? "true" : "false", type: "BOOLEAN" }),
      });
      setAutoSalaryEnabled(enabled);
      toast.success(enabled ? "অটো স্যালারি চালু হয়েছে — স্যালারি তারিখ এলে অটোমেটিক এন্ট্রি হবে" : "অটো স্যালারি বন্ধ হয়েছে — ম্যানুয়ালি করতে হবে");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to toggle");
    } finally {
      setAutoSalaryToggling(false);
    }
  };

  const handleAutoSalary = async () => {
    setAutoSalaryRunning(true);
    try {
      const secret = await getMasterSecret();
      if (!secret) {
        toast.error("Master secret পাওয়া যায়নি");
        return;
      }
      const data = await api<{ entriesCreated?: number; message?: string; disabled?: boolean }>(
        "/api/bot/auto-salary-entries",
        {
          method: "POST",
          body: JSON.stringify({ secret, force: true }),
        }
      );
      if (data.disabled) {
        toast.info("অটো স্যালারি বন্ধ আছে। Generate Now দিয়ে ম্যানুয়ালি করুন।");
        return;
      }
      const count = data.entriesCreated ?? 0;
      if (count > 0) {
        toast.success(`${toBengaliNumber(count)} টি স্যালারি এন্ট্রি তৈরি হয়েছে`);
      } else {
        toast.info(data.message || "কোনো নতুন স্যালারি এন্ট্রি দরকার নেই");
      }
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to trigger auto salary");
    } finally {
      setAutoSalaryRunning(false);
    }
  };

  const handleSave = async (form: BotFormValues) => {
    try {
      if (editing) {
        await api("/api/admin/bots", {
          method: "PATCH",
          body: JSON.stringify({ id: editing.id, ...form }),
        });
        toast.success("Bot updated");
      } else {
        await api("/api/admin/bots", {
          method: "POST",
          body: JSON.stringify(form),
        });
        toast.success("Bot created");
      }
      setDialogOpen(false);
      setEditing(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save bot");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api("/api/admin/bots", {
        method: "DELETE",
        body: JSON.stringify({ id: deleteId }),
      });
      toast.success("Bot deleted");
      setDeleteId(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete bot");
    }
  };

  const toggleActive = async (bot: AdminBot) => {
    try {
      await api("/api/admin/bots", {
        method: "PATCH",
        body: JSON.stringify({ id: bot.id, isActive: !bot.isActive }),
      });
      toast.success(bot.isActive ? "Bot deactivated" : "Bot activated");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to toggle");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bot Users</h1>
          <p className="text-sm text-muted-foreground">{bots.length} configured bots</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* Auto Salary ON/OFF toggle */}
          <div className="flex items-center gap-2 rounded-lg border border-amber-300/50 bg-amber-50/50 dark:bg-amber-950/20 px-3 py-2">
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 whitespace-nowrap">অটো স্যালারি</span>
            <Switch
              checked={autoSalaryEnabled}
              disabled={autoSalaryToggling}
              onCheckedChange={handleToggleAutoSalary}
              aria-label="Toggle auto salary"
            />
            <span className={"text-xs font-bold " + (autoSalaryEnabled ? "text-emerald-600" : "text-muted-foreground")}>
              {autoSalaryEnabled ? "ON (অটো)" : "OFF (ম্যানুয়াল)"}
            </span>
          </div>
          {/* Manual Generate Now button (works regardless of toggle) */}
          <Button
            variant="outline"
            onClick={handleAutoSalary}
            disabled={autoSalaryRunning}
            className="border-amber-300 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:hover:bg-amber-950"
            title="স্যালারি তারিখ পার হয়ে যাওয়া বটগুলোর জন্য এখনই স্যালারি এন্ট্রি তৈরি করুন (ম্যানুয়াল)"
          >
            {autoSalaryRunning ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            Generate Now
          </Button>
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" /> Add Bot
          </Button>
        </div>
      </div>

      {loading ? (
        <Card><CardContent className="p-0"><LoadingState message="Loading bots..." /></CardContent></Card>
      ) : bots.length === 0 ? (
        <Card><CardContent className="p-0"><EmptyState message="No bots configured" icon={<Bot className="h-6 w-6 opacity-50" />} /></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {bots.map((b) => (
            <Card key={b.id} className={!b.isActive ? "opacity-60" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={b.image || undefined} alt={b.name} />
                    <AvatarFallback className={`text-xs text-white ${getAvatarColor(b.name)}`}>
                      {generateAvatar(b.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold truncate">{b.name}</p>
                      <Badge variant={b.isActive ? "default" : "secondary"} className="text-[10px]">
                        {b.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {b.district || "—"} · {formatBDT(b.salary)}
                    </p>
                    <p className="text-xs text-amber-700 dark:text-amber-400 truncate">
                      স্যালারি তারিখ: {formatBengaliDate(b.salaryDate, { withYear: true })}
                    </p>
                  </div>
                </div>
                {b.bio && (
                  <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{b.bio}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline" className="text-[10px]">{b._count.botPosts} posts</Badge>
                  <Badge variant="outline" className="text-[10px]">{b._count.cronLogs} logs</Badge>
                  {b._count.bloggerSources > 0 && (
                    <Badge variant="outline" className="text-[10px] text-emerald-700 dark:text-emerald-400">
                      <Images className="h-2.5 w-2.5 mr-0.5" />
                      {b._count.bloggerSources} source{b._count.bloggerSources === 1 ? "" : "s"}
                    </Badge>
                  )}
                </div>
                <Separator className="my-3" />
                <div className="flex items-center justify-between">
                  <Switch
                    checked={b.isActive}
                    onCheckedChange={() => toggleActive(b)}
                    aria-label="Toggle bot active"
                  />
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPhotoBot(b)}
                      title="Manage blogger photos"
                    >
                      <Images className="h-3.5 w-3.5" />
                      <span className="ml-1 hidden sm:inline">Photos</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(b);
                        setDialogOpen(true);
                      }}
                      title="Edit bot"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-600"
                      onClick={() => setDeleteId(b.id)}
                      title="Delete bot"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <BotDialog
        key={editing?.id || "new"}
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setEditing(null);
        }}
        editing={editing}
        onSave={handleSave}
      />

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this bot?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the bot profile. Existing posts will be retained but unlinked.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-rose-600 hover:bg-rose-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {photoBot && (
        <BotPhotoManager
          key={photoBot.id}
          botId={photoBot.id}
          botName={photoBot.name}
          open={!!photoBot}
          onOpenChange={(o) => !o && setPhotoBot(null)}
        />
      )}
    </div>
  );
}

interface BotFormValues {
  name: string;
  image?: string;
  address?: string;
  district?: string;
  salary?: number;
  salaryDate?: string;
  bio?: string;
  geminiPrompt?: string;
}

function BotDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: AdminBot | null;
  onSave: (v: BotFormValues) => void;
}) {
  const [form, setForm] = useState<BotFormValues>(() => ({
    name: editing?.name ?? "",
    image: editing?.image ?? "",
    address: editing?.address ?? "",
    district: editing?.district ?? "",
    salary: editing?.salary ?? 0,
    salaryDate: editing?.salaryDate ? toDateInputValue(editing.salaryDate) : "",
    bio: editing?.bio ?? "",
    geminiPrompt: editing?.geminiPrompt ?? "",
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Bot" : "Add Bot"}</DialogTitle>
          <DialogDescription>
            Configure a bot profile that can auto-generate community posts via AI.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bot-name">Name *</Label>
              <Input
                id="bot-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bot-salary">Salary (BDT)</Label>
              <Input
                id="bot-salary"
                type="number"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bot-salary-date">স্যালারি তারিখ (Salary Date)</Label>
            <Input
              id="bot-salary-date"
              type="date"
              value={form.salaryDate || ""}
              onChange={(e) => setForm({ ...form, salaryDate: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              এই তারিখে স্বয়ংক্রিয়ভাবে স্যালারি এন্ট্রি তৈরি হবে (Auto Salary Entries API)।
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bot-image">Image URL</Label>
            <Input
              id="bot-image"
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              placeholder="https://..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="bot-address">Address</Label>
              <Input
                id="bot-address"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bot-district">District</Label>
              <Select
                value={form.district || "none"}
                onValueChange={(v) => setForm({ ...form, district: v === "none" ? "" : v })}
              >
                <SelectTrigger id="bot-district">
                  <SelectValue placeholder="Select district" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {DISTRICTS.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bot-bio">Bio</Label>
            <Textarea
              id="bot-bio"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              rows={3}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="bot-prompt">Gemini Prompt</Label>
            <Textarea
              id="bot-prompt"
              value={form.geminiPrompt}
              onChange={(e) => setForm({ ...form, geminiPrompt: e.target.value })}
              rows={5}
              placeholder="Write a short authentic post about parcel work experience..."
            />
            <p className="text-xs text-muted-foreground">
              This prompt is sent to the AI when generating posts on behalf of this bot.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!form.name.trim()}
            onClick={() => onSave(form)}
          >
            {editing ? "Save Changes" : "Create Bot"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// BOT PHOTO MANAGER (Blogger Image Scraper)
// ============================================================

interface BloggerImage {
  id: string;
  imageUrl: string;
  altText: string | null;
  usedStatus: boolean;
  usedInPost: string | null;
  usedAt: string | null;
  createdAt: string;
}

interface BloggerSourceWithImages {
  id: string;
  url: string;
  title: string | null;
  isActive: boolean;
  imageCount: number;
  lastScrapedAt: string | null;
  createdAt: string;
  images: BloggerImage[];
  usedCount: number;
  availableCount: number;
}

function BotPhotoManager({
  botId,
  botName,
  open,
  onOpenChange,
}: {
  botId: string;
  botName: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [sources, setSources] = useState<BloggerSourceWithImages[]>([]);
  const [loading, setLoading] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [openSources, setOpenSources] = useState<Set<string>>(new Set());
  const [deleteSourceId, setDeleteSourceId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const totalImages = useMemo(
    () => sources.reduce((acc, s) => acc + s.images.length, 0),
    [sources]
  );
  const totalUsed = useMemo(
    () => sources.reduce((acc, s) => acc + s.usedCount, 0),
    [sources]
  );
  const totalAvailable = totalImages - totalUsed;

  const load = useCallback(async () => {
    if (!botId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api<{ sources: BloggerSourceWithImages[] }>(
        `/api/admin/bots/${botId}/blogger-sources`
      );
      setSources(data.sources);
      setOpenSources(new Set(data.sources.map((s) => s.id)));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sources");
    } finally {
      setLoading(false);
    }
  }, [botId]);

  useEffect(() => {
    if (open && botId) {
      load();
    }
  }, [open, botId, load]);

  const handleScrape = async () => {
    const trimmed = url.trim();
    if (!trimmed) {
      setError("Please enter a Blogger URL");
      return;
    }
    setScraping(true);
    setError(null);
    try {
      const data = await api<{ source: { id: string }; imagesAdded: number }>(
        `/api/admin/bots/${botId}/blogger-sources`,
        {
          method: "POST",
          body: JSON.stringify({ url: trimmed }),
        }
      );
      toast.success(`Scraped ${data.imagesAdded} image${data.imagesAdded === 1 ? "" : "s"} from blog post`);
      setUrl("");
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to scrape";
      setError(msg);
      toast.error(msg);
    } finally {
      setScraping(false);
    }
  };

  const handleResetOne = async (imageId: string) => {
    setBusy(`reset_${imageId}`);
    try {
      await api(`/api/admin/bots/${botId}/images`, {
        method: "PATCH",
        body: JSON.stringify({ action: "reset_one", imageId }),
      });
      toast.success("Image reset to available");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to reset image");
    } finally {
      setBusy(null);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    setBusy(`delete_${imageId}`);
    try {
      await api(`/api/admin/bots/${botId}/images`, {
        method: "PATCH",
        body: JSON.stringify({ action: "delete_image", imageId }),
      });
      toast.success("Image deleted");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete image");
    } finally {
      setBusy(null);
    }
  };

  const handleResetSource = async (sourceId: string) => {
    setBusy(`reset_source_${sourceId}`);
    try {
      const data = await api<{ count?: number }>(`/api/admin/bots/${botId}/images`, {
        method: "PATCH",
        body: JSON.stringify({ action: "reset_source", sourceId }),
      });
      toast.success(`Reset ${data.count ?? 0} image${data.count === 1 ? "" : "s"} in source`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to reset source");
    } finally {
      setBusy(null);
    }
  };

  const handleResetAll = async () => {
    setBusy("reset_all");
    try {
      const data = await api<{ count?: number }>(`/api/admin/bots/${botId}/images`, {
        method: "PATCH",
        body: JSON.stringify({ action: "reset_all" }),
      });
      toast.success(`Reset all ${data.count ?? 0} image${data.count === 1 ? "" : "s"}`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to reset all images");
    } finally {
      setBusy(null);
    }
  };

  const confirmDeleteSource = async () => {
    if (!deleteSourceId) return;
    const sourceId = deleteSourceId;
    setBusy(`delete_source_${sourceId}`);
    try {
      await api(`/api/admin/bots/${botId}/images?sourceId=${sourceId}`, {
        method: "DELETE",
      });
      toast.success("Source and all its images deleted");
      setDeleteSourceId(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete source");
    } finally {
      setBusy(null);
    }
  };

  const toggleSource = (sourceId: string) => {
    setOpenSources((prev) => {
      const next = new Set(prev);
      if (next.has(sourceId)) {
        next.delete(sourceId);
      } else {
        next.add(sourceId);
      }
      return next;
    });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[92vh] overflow-hidden flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Images className="h-5 w-5 text-emerald-600" />
              Photo Manager — {botName}
            </DialogTitle>
            <DialogDescription>
              Scrape images from Blogger posts and manage their usage for this bot&apos;s photo posts.
            </DialogDescription>
          </DialogHeader>

          {/* Stats summary */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="border-emerald-200 dark:border-emerald-900/60">
              <CardContent className="p-3 text-center">
                <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{totalImages}</p>
                <p className="text-xs text-muted-foreground">Total Images</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <p className="text-2xl font-bold text-teal-600 dark:text-teal-400">{totalAvailable}</p>
                <p className="text-xs text-muted-foreground">Available</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-3 text-center">
                <p className="text-2xl font-bold text-zinc-500 dark:text-zinc-400">{totalUsed}</p>
                <p className="text-xs text-muted-foreground">Used</p>
              </CardContent>
            </Card>
          </div>

          {/* Add Blogger URL section */}
          <div className="space-y-2">
            <Label htmlFor="blogger-url" className="text-sm font-medium">
              Add Blogger URL &amp; Scrape Images
            </Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  id="blogger-url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.blogspot.com/2024/01/post-title.html"
                  className="pl-9"
                  disabled={scraping}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !scraping) {
                      e.preventDefault();
                      handleScrape();
                    }
                  }}
                />
              </div>
              <Button
                onClick={handleScrape}
                disabled={scraping || !url.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {scraping ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Scraping...
                  </>
                ) : (
                  <>
                    <ImagePlus className="h-4 w-4 mr-2" /> Scrape Images
                  </>
                )}
              </Button>
            </div>
            {error && (
              <p className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3 flex-shrink-0" /> {error}
              </p>
            )}
          </div>

          {/* Sources list header + bulk action */}
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm font-medium">
              Scraped Sources ({sources.length})
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetAll}
              disabled={busy === "reset_all" || totalUsed === 0}
            >
              {busy === "reset_all" ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              )}
              Reset All Usage
            </Button>
          </div>

          {/* Sources list — scrollable */}
          <div className="flex-1 overflow-y-auto pr-1 -mr-1 min-h-0 max-h-[48vh]">
            {loading ? (
              <LoadingState message="Loading sources..." />
            ) : sources.length === 0 ? (
              <div className="rounded-lg border border-dashed p-8">
                <EmptyState
                  message="No blogger sources added yet. Paste a Blogger post URL above to scrape images."
                  icon={<Images className="h-6 w-6 opacity-50" />}
                />
              </div>
            ) : (
              <div className="space-y-3">
                {sources.map((source) => {
                  const isOpen = openSources.has(source.id);
                  const resettingSource = busy === `reset_source_${source.id}`;
                  const deletingSource = busy === `delete_source_${source.id}`;
                  return (
                    <Card key={source.id}>
                      <CardContent className="p-0">
                        {/* Collapsible source header */}
                        <div className="flex items-center justify-between gap-2 p-3">
                          <button
                            type="button"
                            onClick={() => toggleSource(source.id)}
                            className="flex-1 min-w-0 text-left"
                            aria-expanded={isOpen}
                            aria-label={isOpen ? "Collapse source" : "Expand source"}
                          >
                            <p className="text-sm font-semibold truncate">
                              {source.title || "Untitled blog post"}
                            </p>
                            <p className="text-xs text-muted-foreground truncate flex items-center gap-1 mt-0.5">
                              <Link2 className="h-3 w-3 flex-shrink-0" />
                              <span className="truncate">{source.url}</span>
                            </p>
                            <div className="flex flex-wrap gap-1.5 mt-1.5">
                              <Badge variant="outline" className="text-[10px]">
                                {source.images.length} image{source.images.length === 1 ? "" : "s"}
                              </Badge>
                              <Badge className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                                {source.availableCount} available
                              </Badge>
                              {source.usedCount > 0 && (
                                <Badge className="text-[10px] bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                                  {source.usedCount} used
                                </Badge>
                              )}
                            </div>
                          </button>
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={resettingSource || source.usedCount === 0}
                              onClick={() => handleResetSource(source.id)}
                              title="Reset all image usage in this source"
                            >
                              {resettingSource ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5" />
                              )}
                              <span className="ml-1 hidden sm:inline">Reset</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600 hover:text-rose-700"
                              disabled={deletingSource}
                              onClick={() => setDeleteSourceId(source.id)}
                              title="Delete source and all its images"
                            >
                              {deletingSource ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <button
                              type="button"
                              onClick={() => toggleSource(source.id)}
                              className="ml-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                              aria-label={isOpen ? "Collapse" : "Expand"}
                            >
                              {isOpen ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Image grid (collapsible) */}
                        {isOpen && (
                          <div className="px-3 pb-3">
                            <Separator className="mb-3" />
                            {source.images.length === 0 ? (
                              <p className="text-xs text-muted-foreground text-center py-4">
                                No images in this source.
                              </p>
                            ) : (
                              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                                {source.images.map((img) => {
                                  const isUsed = img.usedStatus;
                                  const resetting = busy === `reset_${img.id}`;
                                  const deleting = busy === `delete_${img.id}`;
                                  return (
                                    <div
                                      key={img.id}
                                      className={`rounded-lg border overflow-hidden bg-card flex flex-col transition-opacity ${
                                        isUsed ? "opacity-50" : ""
                                      }`}
                                    >
                                      <div className="relative aspect-square bg-muted">
                                        <img
                                          src={img.imageUrl}
                                          alt={img.altText || ""}
                                          loading="lazy"
                                          className="h-full w-full object-cover"
                                        />
                                        <div className="absolute top-1.5 right-1.5">
                                          {isUsed ? (
                                            <Badge className="text-[10px] bg-zinc-900/80 text-white line-through">
                                              Used
                                            </Badge>
                                          ) : (
                                            <Badge className="text-[10px] bg-emerald-600 text-white">
                                              Available
                                            </Badge>
                                          )}
                                        </div>
                                      </div>
                                      <div className="p-2 flex flex-col gap-1.5 flex-1">
                                        {img.altText ? (
                                          <p className="text-[11px] text-muted-foreground line-clamp-2 min-h-[28px]">
                                            {img.altText}
                                          </p>
                                        ) : (
                                          <p className="text-[11px] text-muted-foreground/60 italic min-h-[28px]">
                                            No alt text
                                          </p>
                                        )}
                                        {isUsed && img.usedInPost && (
                                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate" title={img.usedInPost}>
                                            Used in: {img.usedInPost}
                                          </p>
                                        )}
                                        <div className="flex gap-1 mt-auto">
                                          {isUsed && (
                                            <Button
                                              variant="outline"
                                              size="sm"
                                              className="h-7 flex-1 text-xs"
                                              disabled={resetting}
                                              onClick={() => handleResetOne(img.id)}
                                              title="Reset this image to available"
                                            >
                                              {resetting ? (
                                                <Loader2 className="h-3 w-3 animate-spin" />
                                              ) : (
                                                <>
                                                  <RotateCcw className="h-3 w-3 mr-1" />
                                                  Reset
                                                </>
                                              )}
                                            </Button>
                                          )}
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 text-rose-600 hover:text-rose-700 text-xs"
                                            disabled={deleting}
                                            onClick={() => handleDeleteImage(img.id)}
                                            title="Delete this image"
                                          >
                                            {deleting ? (
                                              <Loader2 className="h-3 w-3 animate-spin" />
                                            ) : (
                                              <Trash2 className="h-3 w-3" />
                                            )}
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete source confirmation */}
      <AlertDialog open={!!deleteSourceId} onOpenChange={(o) => !o && setDeleteSourceId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this blogger source?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the blogger source and all of its scraped images. Existing posts that already used these images will be unaffected. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeleteSource}
              className="bg-rose-600 hover:bg-rose-700"
            >
              Delete Source
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

// ============================================================
// SALARY TAB
// ============================================================

interface SalaryFormValues {
  name: string;
  address: string;
  district?: string;
  salary: number;
  date: string;
}

function SalaryTab() {
  const [entries, setEntries] = useState<SalaryEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [totalPaid, setTotalPaid] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SalaryEntry | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ entries: SalaryEntry[]; total: number; totalPages: number; totalPaid: number }>(
        `/api/admin/salary?page=${page}&limit=20`
      );
      setEntries(data.entries);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setTotalPaid(data.totalPaid);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load salary data");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (form: SalaryFormValues) => {
    try {
      if (editing) {
        await api("/api/admin/salary", {
          method: "PATCH",
          body: JSON.stringify({ id: editing.id, ...form }),
        });
        toast.success("Entry updated");
      } else {
        await api("/api/admin/salary", {
          method: "POST",
          body: JSON.stringify(form),
        });
        toast.success("Entry created");
      }
      setDialogOpen(false);
      setEditing(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save entry");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api("/api/admin/salary", {
        method: "DELETE",
        body: JSON.stringify({ id: deleteId }),
      });
      toast.success("Entry deleted");
      setDeleteId(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete entry");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Salary Management</h1>
          <p className="text-sm text-muted-foreground">
            {total} entries · Total paid: <span className="font-semibold text-emerald-600">{formatBDT(totalPaid)}</span>
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" /> Add Entry
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingState message="Loading salary data..." />
          ) : entries.length === 0 ? (
            <EmptyState message="No salary entries" icon={<Wallet className="h-6 w-6 opacity-50" />} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>District</TableHead>
                      <TableHead className="text-right">Salary</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((e) => (
                      <TableRow key={e.id}>
                        <TableCell className="font-medium">{e.name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{e.address}</TableCell>
                        <TableCell className="text-sm">{e.district || "—"}</TableCell>
                        <TableCell className="text-right font-semibold text-emerald-600">{formatBDT(e.salary)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{formatDate(e.date)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setEditing(e);
                                setDialogOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-rose-600"
                              onClick={() => setDeleteId(e.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="p-4 border-t">
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <SalaryDialog
        key={editing?.id || "new"}
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setEditing(null);
        }}
        editing={editing}
        onSave={handleSave}
      />

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This salary record will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-rose-600 hover:bg-rose-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SalaryDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: SalaryEntry | null;
  onSave: (v: SalaryFormValues) => void;
}) {
  const [form, setForm] = useState<SalaryFormValues>(() => ({
    name: editing?.name ?? "",
    address: editing?.address ?? "",
    district: editing?.district ?? "",
    salary: editing?.salary ?? 0,
    date: (editing ? new Date(editing.date) : new Date()).toISOString().slice(0, 10),
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Salary Entry" : "Add Salary Entry"}</DialogTitle>
          <DialogDescription>Record a salary payment to a worker.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="sal-name">Worker Name *</Label>
            <Input
              id="sal-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sal-address">Address *</Label>
            <Input
              id="sal-address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sal-district">District</Label>
              <Select
                value={form.district || "none"}
                onValueChange={(v) => setForm({ ...form, district: v === "none" ? "" : v })}
              >
                <SelectTrigger id="sal-district">
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— None —</SelectItem>
                  {DISTRICTS.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sal-amount">Salary (BDT) *</Label>
              <Input
                id="sal-amount"
                type="number"
                value={form.salary}
                onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sal-date">Payment Date</Label>
            <Input
              id="sal-date"
              type="date"
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!form.name.trim() || !form.address.trim()}
            onClick={() => onSave(form)}
          >
            {editing ? "Save Changes" : "Create Entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// SALARY NOTIFICATIONS TAB
// ============================================================

interface NotifFormValues {
  name: string;
  address: string;
  salary: number;
}

function SalaryNotificationsTab() {
  const [items, setItems] = useState<SalaryNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<SalaryNotification | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ notifications: SalaryNotification[] }>(
        "/api/admin/salary-notifications"
      );
      setItems(data.notifications);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (form: NotifFormValues) => {
    try {
      if (editing) {
        await api("/api/admin/salary-notifications", {
          method: "PATCH",
          body: JSON.stringify({ id: editing.id, ...form }),
        });
        toast.success("Notification updated");
      } else {
        await api("/api/admin/salary-notifications", {
          method: "POST",
          body: JSON.stringify(form),
        });
        toast.success("Notification created");
      }
      setDialogOpen(false);
      setEditing(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api("/api/admin/salary-notifications", {
        method: "DELETE",
        body: JSON.stringify({ id: deleteId }),
      });
      toast.success("Notification deleted");
      setDeleteId(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const toggleActive = async (n: SalaryNotification) => {
    try {
      await api("/api/admin/salary-notifications", {
        method: "PATCH",
        body: JSON.stringify({ id: n.id, isActive: !n.isActive }),
      });
      toast.success(n.isActive ? "Deactivated" : "Activated");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to toggle");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Salary Notifications</h1>
          <p className="text-sm text-muted-foreground">
            {items.length} items · These appear as floating toast popups on the homepage
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" /> Add
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingState message="Loading notifications..." />
          ) : items.length === 0 ? (
            <EmptyState message="No notifications" icon={<Bell className="h-6 w-6 opacity-50" />} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead className="text-right">Salary</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((n) => (
                    <TableRow key={n.id}>
                      <TableCell className="font-medium">{n.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[260px] truncate">{n.address}</TableCell>
                      <TableCell className="text-right font-semibold text-emerald-600">{formatBDT(n.salary)}</TableCell>
                      <TableCell>
                        <Switch
                          checked={n.isActive}
                          onCheckedChange={() => toggleActive(n)}
                          aria-label="Toggle active"
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditing(n);
                              setDialogOpen(true);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-rose-600"
                            onClick={() => setDeleteId(n.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <NotifDialog
        key={editing?.id || "new"}
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o);
          if (!o) setEditing(null);
        }}
        editing={editing}
        onSave={handleSave}
      />

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this notification?</AlertDialogTitle>
            <AlertDialogDescription>It will no longer appear in the floating popup.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-rose-600 hover:bg-rose-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function NotifDialog({
  open,
  onOpenChange,
  editing,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing: SalaryNotification | null;
  onSave: (v: NotifFormValues) => void;
}) {
  const [form, setForm] = useState<NotifFormValues>(() => ({
    name: editing?.name ?? "",
    address: editing?.address ?? "",
    salary: editing?.salary ?? 0,
  }));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit Notification" : "Add Notification"}</DialogTitle>
          <DialogDescription>Shown as a floating popup on the homepage.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="n-name">Name *</Label>
            <Input id="n-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="n-address">Address *</Label>
            <Input id="n-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="n-salary">Salary (BDT) *</Label>
            <Input
              id="n-salary"
              type="number"
              value={form.salary}
              onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button
            disabled={!form.name.trim() || !form.address.trim()}
            onClick={() => onSave(form)}
          >
            {editing ? "Save Changes" : "Create"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================
// VIDEOS TAB
// ============================================================

interface VideoFormValues {
  url: string;
  title?: string;
  category?: string;
  description?: string;
}

function VideosTab() {
  const [videos, setVideos] = useState<AdminVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<AdminVideo | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ videos: AdminVideo[] }>("/api/admin/videos");
      setVideos(data.videos);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load videos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (form: VideoFormValues) => {
    try {
      if (editing) {
        await api("/api/admin/videos", {
          method: "PATCH",
          body: JSON.stringify({ id: editing.id, ...form }),
        });
        toast.success("Video updated");
      } else {
        await api("/api/admin/videos", {
          method: "POST",
          body: JSON.stringify(form),
        });
        toast.success("Video added");
      }
      setDialogOpen(false);
      setEditing(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save video");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api("/api/admin/videos", {
        method: "DELETE",
        body: JSON.stringify({ id: deleteId }),
      });
      toast.success("Video deleted");
      setDeleteId(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const toggleActive = async (v: AdminVideo) => {
    try {
      await api("/api/admin/videos", {
        method: "PATCH",
        body: JSON.stringify({ id: v.id, isActive: !v.isActive }),
      });
      toast.success(v.isActive ? "Hidden" : "Published");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to toggle");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Video Gallery</h1>
          <p className="text-sm text-muted-foreground">{videos.length} videos</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4 mr-2" /> Add Video
        </Button>
      </div>

      {loading ? (
        <Card><CardContent className="p-0"><LoadingState message="Loading videos..." /></CardContent></Card>
      ) : videos.length === 0 ? (
        <Card><CardContent className="p-0"><EmptyState message="No videos yet" icon={<Video className="h-6 w-6 opacity-50" />} /></CardContent></Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {videos.map((v) => (
            <Card key={v.id} className={v.isActive ? "" : "opacity-60"}>
              <div className="relative aspect-video bg-muted">
                <img
                  src={v.thumbnail}
                  alt={v.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <PlayCircle className="h-10 w-10 text-white/90" />
                </div>
                {v.category && (
                  <Badge className="absolute top-2 left-2 bg-emerald-600 text-white">{v.category}</Badge>
                )}
              </div>
              <CardContent className="p-3">
                <p className="text-sm font-medium line-clamp-2">{v.title}</p>
                {v.description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{v.description}</p>
                )}
                <Separator className="my-2" />
                <div className="flex items-center justify-between">
                  <Switch
                    checked={v.isActive}
                    onCheckedChange={() => toggleActive(v)}
                    aria-label="Toggle video visibility"
                  />
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(v);
                        setDialogOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-rose-600"
                      onClick={() => setDeleteId(v.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setEditing(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Video" : "Add Video"}</DialogTitle>
            <DialogDescription>YouTube URLs only. Thumbnail is auto-extracted.</DialogDescription>
          </DialogHeader>
          <VideoForm key={editing?.id || "new"} editing={editing} onSave={handleSave} onCancel={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this video?</AlertDialogTitle>
            <AlertDialogDescription>It will be removed from the gallery.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-rose-600 hover:bg-rose-700">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function VideoForm({
  editing,
  onSave,
  onCancel,
}: {
  editing: AdminVideo | null;
  onSave: (v: VideoFormValues) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<VideoFormValues>(() => ({
    url: editing?.url ?? "",
    title: editing?.title ?? "",
    category: editing?.category ?? "",
    description: editing?.description ?? "",
  }));

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor="v-url">YouTube URL *</Label>
        <Input
          id="v-url"
          value={form.url}
          onChange={(e) => setForm({ ...form, url: e.target.value })}
          placeholder="https://youtube.com/watch?v=..."
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="v-title">Title</Label>
        <Input
          id="v-title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Auto-generated if blank"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="v-category">Category</Label>
        <Input
          id="v-category"
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          placeholder="e.g. Tutorial, Testimonial"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="v-desc">Description</Label>
        <Textarea
          id="v-desc"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={3}
        />
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button disabled={!form.url.trim()} onClick={() => onSave(form)}>
          {editing ? "Save Changes" : "Add Video"}
        </Button>
      </DialogFooter>
    </div>
  );
}

// ============================================================
// BAD WORDS TAB
// ============================================================

function BadWordsTab() {
  const [words, setWords] = useState<BadWord[]>([]);
  const [loading, setLoading] = useState(true);
  const [word, setWord] = useState("");
  const [language, setLanguage] = useState("ANY");
  const [pattern, setPattern] = useState("");
  const [creating, setCreating] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ words: BadWord[] }>("/api/admin/bad-words");
      setWords(data.words);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load bad words");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim()) return;
    setCreating(true);
    try {
      await api("/api/admin/bad-words", {
        method: "POST",
        body: JSON.stringify({ word: word.trim(), language, pattern: pattern.trim() || undefined }),
      });
      toast.success("Bad word added");
      setWord("");
      setPattern("");
      setLanguage("ANY");
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add");
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await api("/api/admin/bad-words", {
        method: "DELETE",
        body: JSON.stringify({ id: deleteId }),
      });
      toast.success("Bad word removed");
      setDeleteId(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Bad Words Filter</h1>
        <p className="text-sm text-muted-foreground">
          Posts containing these words are held for moderation. {words.length} words configured.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Plus className="h-4 w-4" /> Add New Word
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex flex-wrap items-end gap-3">
            <div className="space-y-1.5 flex-1 min-w-[180px]">
              <Label htmlFor="bw-word">Word *</Label>
              <Input
                id="bw-word"
                value={word}
                onChange={(e) => setWord(e.target.value)}
                placeholder="e.g. scam"
              />
            </div>
            <div className="space-y-1.5 w-32">
              <Label htmlFor="bw-lang">Language</Label>
              <Select value={language} onValueChange={setLanguage}>
                <SelectTrigger id="bw-lang">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ANY">Any</SelectItem>
                  <SelectItem value="EN">English</SelectItem>
                  <SelectItem value="BN">Bangla</SelectItem>
                  <SelectItem value="SYMBOL">Symbol</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5 flex-1 min-w-[180px]">
              <Label htmlFor="bw-pattern">Regex Pattern (optional)</Label>
              <Input
                id="bw-pattern"
                value={pattern}
                onChange={(e) => setPattern(e.target.value)}
                placeholder="e.g. s[\\@]am"
              />
            </div>
            <Button type="submit" disabled={creating || !word.trim()}>
              {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              <span className="ml-1">Add</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingState message="Loading bad words..." />
          ) : words.length === 0 ? (
            <EmptyState message="No bad words configured" icon={<ShieldAlert className="h-6 w-6 opacity-50" />} />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Word</TableHead>
                    <TableHead>Language</TableHead>
                    <TableHead>Pattern</TableHead>
                    <TableHead>Added</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {words.map((w) => (
                    <TableRow key={w.id}>
                      <TableCell className="font-medium">{w.word}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px]">{w.language}</Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground font-mono">{w.pattern || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{timeAgo(w.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-rose-600"
                          onClick={() => setDeleteId(w.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this word?</AlertDialogTitle>
            <AlertDialogDescription>Posts containing this word will no longer be flagged.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-rose-600 hover:bg-rose-700">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============================================================
// AI SETTINGS TAB
// ============================================================

function AiSettingsTab() {
  const [settings, setSettings] = useState<AiSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<AiSettings>("/api/admin/ai-settings");
      setSettings(data);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load AI settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await api("/api/admin/ai-settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      toast.success("AI settings saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading AI settings..." />;
  if (!settings) return <EmptyState message="No settings found" />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BrainCircuit className="h-6 w-6 text-primary" /> AI Settings
          </h1>
          <p className="text-sm text-muted-foreground">Configure prompts and parameters for AI-generated bot content</p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Check className="h-4 w-4 mr-2" />}
          Save Changes
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">API Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ai-key">Gemini API Key</Label>
              <Input
                id="ai-key"
                type="password"
                value={settings.geminiApiKey}
                onChange={(e) => setSettings({ ...settings, geminiApiKey: e.target.value })}
                placeholder="AIza..."
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ai-temp">Default Temperature</Label>
                <Input
                  id="ai-temp"
                  type="number"
                  step="0.1"
                  min="0"
                  max="2"
                  value={settings.defaultTemp}
                  onChange={(e) => setSettings({ ...settings, defaultTemp: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ai-tokens">Max Tokens</Label>
                <Input
                  id="ai-tokens"
                  type="number"
                  value={settings.maxTokens}
                  onChange={(e) => setSettings({ ...settings, maxTokens: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ai-tone">Reply Tone</Label>
                <Input
                  id="ai-tone"
                  value={settings.replyTone}
                  onChange={(e) => setSettings({ ...settings, replyTone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ai-maxreply">Reply Max Length</Label>
                <Input
                  id="ai-maxreply"
                  type="number"
                  value={settings.replyMaxLength}
                  onChange={(e) => setSettings({ ...settings, replyMaxLength: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <p className="text-sm font-medium">Safety Enabled</p>
                <p className="text-xs text-muted-foreground">Block unsafe AI outputs</p>
              </div>
              <Switch
                checked={settings.safetyEnabled}
                onCheckedChange={(c) => setSettings({ ...settings, safetyEnabled: c })}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Prompts</CardTitle>
            <CardDescription>Templates for AI-generated content</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="prompt-text">Text Post Prompt</Label>
              <Textarea
                id="prompt-text"
                value={settings.textPostPrompt}
                onChange={(e) => setSettings({ ...settings, textPostPrompt: e.target.value })}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prompt-photo">Photo Post Prompt</Label>
              <Textarea
                id="prompt-photo"
                value={settings.photoPostPrompt}
                onChange={(e) => setSettings({ ...settings, photoPostPrompt: e.target.value })}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prompt-reply">Auto Reply Prompt</Label>
              <Textarea
                id="prompt-reply"
                value={settings.autoReplyPrompt}
                onChange={(e) => setSettings({ ...settings, autoReplyPrompt: e.target.value })}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prompt-fallback">Fallback Prompt</Label>
              <Textarea
                id="prompt-fallback"
                value={settings.fallbackPrompt}
                onChange={(e) => setSettings({ ...settings, fallbackPrompt: e.target.value })}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Auto-Reply Rules Card - Admin configurable */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            Bot Auto-Reply Rules
          </CardTitle>
          <CardDescription>
            Configure how bots reply to community posts (Bot API 4 - cron compatible). These rules control what bots CAN and CANNOT say when auto-replying.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between rounded-md border p-3 bg-emerald-500/5 border-emerald-500/20">
            <div>
              <p className="text-sm font-medium">Auto-Reply Enabled</p>
              <p className="text-xs text-muted-foreground">Master switch for the auto-reply cron job</p>
            </div>
            <Switch
              checked={settings.autoReplyEnabled}
              onCheckedChange={(c) => setSettings({ ...settings, autoReplyEnabled: c })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="reply-interval">Reply Check Interval (hours)</Label>
              <Input
                id="reply-interval"
                type="number"
                min="1"
                max="168"
                value={settings.replyIntervalHours}
                onChange={(e) => setSettings({ ...settings, replyIntervalHours: Number(e.target.value) })}
              />
              <p className="text-xs text-muted-foreground">How far back to look for unreplied posts</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="reply-maxlen">Reply Max Length (chars)</Label>
              <Input
                id="reply-maxlen"
                type="number"
                min="50"
                max="500"
                value={settings.replyMaxLength}
                onChange={(e) => setSettings({ ...settings, replyMaxLength: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reply-allowed">Allowed Reply Styles</Label>
            <Input
              id="reply-allowed"
              value={settings.replyAllowedStyles}
              onChange={(e) => setSettings({ ...settings, replyAllowedStyles: e.target.value })}
              placeholder="supportive,celebratory,curious,experienced"
            />
            <p className="text-xs text-muted-foreground">Comma-separated. Bots will pick one of these styles.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reply-forbidden">Forbidden Reply Styles (NEVER use)</Label>
            <Input
              id="reply-forbidden"
              value={settings.replyForbiddenStyles}
              onChange={(e) => setSettings({ ...settings, replyForbiddenStyles: e.target.value })}
              placeholder="promotional,spammy,aggressive,off-topic"
              className="border-rose-500/30"
            />
            <p className="text-xs text-muted-foreground">Comma-separated. Bots will NEVER use these styles.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reply-context">Reply Context / Instructions</Label>
            <Textarea
              id="reply-context"
              value={settings.replyContext}
              onChange={(e) => setSettings({ ...settings, replyContext: e.target.value })}
              rows={3}
              placeholder="You are replying to a fellow community member's post about their parcel work experience. Be warm, authentic, and natural."
            />
            <p className="text-xs text-muted-foreground">General context given to the AI when generating replies.</p>
          </div>

          <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
            <p className="font-medium text-foreground mb-1">Cron Endpoint:</p>
            <code className="text-primary">GET /api/bot/auto-reply?secret=parcelwork-cron-secret</code>
            <p className="mt-2">This API checks ALL community posts (bot + real user) within the last {settings.replyIntervalHours}h. If a post has no bot reply yet, a random bot generates a natural reply using the rules above.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// SITE SETTINGS TAB
// ============================================================

function SiteSettingsTab() {
  const [settings, setSettings] = useState<Record<string, { value: string; type: string }>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  const DEFAULT_KEYS = [
    { key: "company_name", label: "🏷️ Company / Site Name (navbar + footer + hero + about)", type: "STRING" },
    { key: "established_year", label: "📅 Established Year (hero + about)", type: "STRING" },
    { key: "total_workers", label: "Total Workers (boost)", type: "NUMBER" },
    { key: "total_parcels", label: "Total Parcels Delivered (boost)", type: "NUMBER" },
    { key: "total_districts", label: "Total Districts (override; 0 = auto count)", type: "NUMBER" },
    { key: "community_members", label: "Community Members (boost)", type: "NUMBER" },
    { key: "total_paid", label: "Total Salary Paid (boost, BDT)", type: "NUMBER" },
    { key: "home_video_count", label: "🏠 Home: Videos to Show (1-50)", type: "NUMBER" },
    { key: "home_salary_count", label: "💰 Home: Salary Proofs to Show (1-100)", type: "NUMBER" },
    { key: "home_community_count", label: "💬 Home: Community Posts to Show (1-50)", type: "NUMBER" },
    { key: "salary_notification_enabled", label: "Salary Notification Popup", type: "BOOLEAN" },
    { key: "salary_notification_delay", label: "Notification Delay (seconds)", type: "NUMBER" },
    // --- Admin login ---
    { key: "admin_login_phone", label: "🔐 Admin Login Phone (admin logs in with this number)", type: "STRING" },
    // --- Auto salary ---
    { key: "auto_salary_enabled", label: "💰 Auto Salary Entry (ON = automatic, OFF = manual)", type: "BOOLEAN" },
    // --- Site branding & footer customization ---
    { key: "site_title", label: "🏷️ Site Title (override; empty = use Company Name)", type: "STRING" },
    { key: "site_logo_url", label: "🖼️ Site Logo URL (shown in navbar/footer)", type: "STRING" },
    { key: "top_marquee_text", label: "📢 Top Scrolling Banner Text (marquee)", type: "STRING" },
    { key: "footer_tagline", label: "📝 Footer Tagline (under brand name)", type: "STRING" },
    { key: "footer_description", label: "📝 Footer Description (paragraph)", type: "STRING" },
    { key: "footer_copyright", label: "© Footer Copyright (override full text)", type: "STRING" },
    { key: "footer_trusted_by", label: "✅ Footer Trusted-By line", type: "STRING" },
    // --- Contact customization (footer + contact page) ---
    { key: "contact_email", label: "📧 Contact: Email (footer + contact page)", type: "STRING" },
    { key: "contact_phone", label: "📞 Contact: Phone (footer + contact page)", type: "STRING" },
    { key: "contact_office_address", label: "📍 Contact: Office Address", type: "STRING" },
    { key: "contact_office_hours", label: "🕐 Contact: Office Hours", type: "STRING" },
    { key: "contact_quick_response", label: "💬 Contact: Quick Response Promise", type: "STRING" },
    // --- Job details customization (How It Works page) ---
    { key: "registration_fee", label: "💰 Registration Fee (BDT) — default 510", type: "NUMBER" },
    { key: "registration_number", label: "📞 Registration bKash/Contact Number", type: "STRING" },
    { key: "payment_method", label: "💳 Payment Method (e.g. বিকাশ পার্সোনাল)", type: "STRING" },
    { key: "payment_number", label: "💳 Payment Number (where users send the fee)", type: "STRING" },
    { key: "job_total_salary", label: "💼 Job: Total Monthly Salary (BDT) — default 25000", type: "NUMBER" },
    { key: "job_advance_payment", label: "💵 Job: Advance Payment (BDT) — default 12500", type: "NUMBER" },
    { key: "job_delivery_charge", label: "🚚 Job: Delivery Charge (BDT) — default 150", type: "NUMBER" },
    { key: "job_withdraw_condition", label: "⚠️ Job: Withdraw Condition Amount (BDT) — default 2199", type: "NUMBER" },
    { key: "job_details_intro", label: "📝 Job: Details Intro Paragraph", type: "STRING" },
    { key: "job_requirements", label: "📝 Job: Requirements (one per line)", type: "STRING" },
    { key: "job_important_notes", label: "📝 Job: Important Notes (one per line)", type: "STRING" },
    { key: "job_delivery_payment_process", label: "📝 Job: Delivery & Payment Process (paragraph)", type: "STRING" },
  ];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ settings: Record<string, { value: string; type: string }> }>(
        "/api/admin/settings"
      );
      setSettings(data.settings);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const getValue = (key: string) => settings[key]?.value || "";
  const getType = (key: string) => settings[key]?.type || "STRING";

  const handleSave = async (key: string, value: string, type?: string) => {
    setSaving(key);
    try {
      await api("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ key, value, type: type || getType(key) }),
      });
      toast.success(`${key} saved`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(null);
    }
  };

  if (loading) return <LoadingState message="Loading settings..." />;

  // Multi-line fields use a Textarea (label starts with 📝 or contains "paragraph" / "per line")
  const isMultiline = (label: string) =>
    label.startsWith("📝") || /paragraph|per line/i.test(label);

  // Group keys into sections for readability
  const SECTIONS = [
    { title: "🔐 অ্যাডমিন লগইন", hint: "অ্যাডমিন যে ফোন নম্বর দিয়ে লগইন করবে", keys: ["admin_login_phone"] },
    { title: "🏷️ ব্র্যান্ড ও কোম্পানি", hint: "নাভবার, ফুটার, হিরো, অ্যাবাউট পেজে দেখায়", keys: ["company_name", "established_year", "site_title", "site_logo_url", "top_marquee_text"] },
    { title: "🏠 হোম পেজ সেটিংস", hint: "স্ট্যাটস বুস্ট + সেকশন সাইজ", keys: ["total_workers", "total_parcels", "total_districts", "community_members", "total_paid", "home_video_count", "home_salary_count", "home_community_count", "salary_notification_enabled", "salary_notification_delay"] },
    { title: "📝 ফুটার কাস্টমাইজেশন", hint: "ফুটারের টেক্সট", keys: ["footer_tagline", "footer_description", "footer_copyright", "footer_trusted_by"] },
    { title: "📞 যোগাযোগ তথ্য", hint: "ফুটার + কন্টাক্ট পেজ", keys: ["contact_email", "contact_phone", "contact_office_address", "contact_office_hours", "contact_quick_response"] },
    { title: "💼 কাজের বিস্তারিত (How It Works)", hint: "রেজিস্ট্রেশন ফি, বেতন, কাজের বিবরণ — সব How It Works পেজে দেখায়", keys: ["registration_fee", "registration_number", "payment_method", "payment_number", "job_total_salary", "job_advance_payment", "job_delivery_charge", "job_withdraw_condition", "job_details_intro", "job_requirements", "job_important_notes", "job_delivery_payment_process"] },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Site Settings</h1>
        <p className="text-sm text-muted-foreground">
          সাইটের সব কন্টেন্ট এখান থেকে কাস্টমাইজ করুন — প্রতিটি পরিবর্তন সাইটে তাৎক্ষণিকভাবে দেখা যাবে।
        </p>
      </div>

      {SECTIONS.map((section) => (
        <Card key={section.title}>
          <CardHeader>
            <CardTitle className="text-base">{section.title}</CardTitle>
            <CardDescription>{section.hint}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {section.keys.map((k) => {
              const item = DEFAULT_KEYS.find((d) => d.key === k);
              if (!item) return null;
              const value = getValue(item.key);
              const isBool = item.type === "BOOLEAN";
              const multiline = isMultiline(item.label);
              return (
                <div
                  key={item.key}
                  className={multiline
                    ? "rounded-md border p-3 space-y-2"
                    : "flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"}
                >
                  <div className="min-w-0 flex-1">
                    <Label className="text-sm font-medium">{item.label}</Label>
                    <p className="text-xs text-muted-foreground font-mono">{item.key}</p>
                  </div>
                  <div className={multiline ? "flex items-end gap-2" : "flex items-center gap-2"}>
                    {isBool ? (
                      <Select
                        value={value || "true"}
                        onValueChange={(v) => handleSave(item.key, v, "BOOLEAN")}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="true">Enabled</SelectItem>
                          <SelectItem value="false">Disabled</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : multiline ? (
                      <Textarea
                        className="min-h-[80px] flex-1"
                        value={value}
                        placeholder={item.type === "NUMBER" ? "0" : ""}
                        onChange={(e) => {
                          const next = { ...settings };
                          next[item.key] = { value: e.target.value, type: item.type };
                          setSettings(next);
                        }}
                      />
                    ) : (
                      <Input
                        className="w-48"
                        value={value}
                        placeholder={item.type === "NUMBER" ? "0" : ""}
                        onChange={(e) => {
                          const next = { ...settings };
                          next[item.key] = { value: e.target.value, type: item.type };
                          setSettings(next);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            handleSave(item.key, (e.target as HTMLInputElement).value, item.type);
                          }
                        }}
                      />
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={saving === item.key}
                      onClick={() => handleSave(item.key, value, item.type)}
                    >
                      {saving === item.key ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

// ============================================================
// CRON LOGS TAB
// ============================================================

function CronLogsTab() {
  const [logs, setLogs] = useState<CronLog[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [jobName, setJobName] = useState("all");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "30",
        jobName,
        status,
      });
      const data = await api<{ logs: CronLog[]; total: number; totalPages: number }>(
        `/api/admin/cron-logs?${params}`
      );
      setLogs(data.logs);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load cron logs");
    } finally {
      setLoading(false);
    }
  }, [page, jobName, status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Cron Logs</h1>
          <p className="text-sm text-muted-foreground">{total} log entries</p>
        </div>
        <div className="flex gap-2">
          <Select value={jobName} onValueChange={(v) => { setJobName(v); setPage(1); }}>
            <SelectTrigger className="w-44">
              <SelectValue placeholder="Job" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Jobs</SelectItem>
              <SelectItem value="BOT_TEXT_POST">Text Post</SelectItem>
              <SelectItem value="BOT_PHOTO_POST">Photo Post</SelectItem>
              <SelectItem value="BOT_AUTO_REPLY">Auto Reply</SelectItem>
            </SelectContent>
          </Select>
          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="SUCCESS">Success</SelectItem>
              <SelectItem value="FAILED">Failed</SelectItem>
              <SelectItem value="RUNNING">Running</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <LoadingState message="Loading logs..." />
          ) : logs.length === 0 ? (
            <EmptyState message="No logs found" icon={<ScrollText className="h-6 w-6 opacity-50" />} />
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Job</TableHead>
                      <TableHead>Bot</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Message</TableHead>
                      <TableHead className="text-right">Duration</TableHead>
                      <TableHead>Time</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="font-medium text-xs">{l.jobName.replace(/_/g, " ")}</TableCell>
                        <TableCell className="text-sm">{l.botUser?.name || "—"}</TableCell>
                        <TableCell><StatusBadge status={l.status} /></TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-[280px] truncate">
                          {l.message || "—"}
                        </TableCell>
                        <TableCell className="text-right text-xs">
                          {l.duration !== null ? `${l.duration}ms` : "—"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {timeAgo(l.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="p-4 border-t">
                <Pagination page={page} totalPages={totalPages} onChange={setPage} />
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// SYSTEM TAB (bot triggers)
// ============================================================

function SystemTab() {
  const [running, setRunning] = useState<string | null>(null);

  const trigger = async (endpoint: string, label: string) => {
    setRunning(endpoint);
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ secret: CRON_SECRET }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = (data as { error?: string }).error || `Failed (${res.status})`;
        toast.error(`${label}: ${msg}`);
        return;
      }
      toast.success(`${label} triggered`, {
        description: typeof data === "object" ? JSON.stringify(data).slice(0, 200) : String(data),
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Request failed");
    } finally {
      setRunning(null);
    }
  };

  const triggers = [
    {
      endpoint: "/api/bot/text-post",
      label: "Generate Text Post",
      description: "Trigger a random bot to create a text-only community post using AI.",
      icon: MessageSquare,
      color: "bg-emerald-600 hover:bg-emerald-700",
    },
    {
      endpoint: "/api/bot/photo-post",
      label: "Generate Photo Post",
      description: "Trigger a bot to create a post with an AI-generated photo caption.",
      icon: Sparkles,
      color: "bg-teal-600 hover:bg-teal-700",
    },
    {
      endpoint: "/api/bot/auto-reply",
      label: "Run Auto Reply",
      description: "Trigger bots to reply to recent community posts.",
      icon: Bot,
      color: "bg-cyan-600 hover:bg-cyan-700",
    },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <ServerCog className="h-6 w-6 text-primary" /> System Info
        </h1>
        <p className="text-sm text-muted-foreground">
          Manually trigger bot jobs (these normally run on a cron schedule)
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Manual Bot Triggers</CardTitle>
          <CardDescription>
            Each button calls the corresponding bot API with the cron secret. Results are shown in a toast.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {triggers.map((t) => {
            const Icon = t.icon;
            const isRunning = running === t.endpoint;
            return (
              <div
                key={t.endpoint}
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-4"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary shrink-0">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{t.label}</p>
                    <p className="text-xs text-muted-foreground">{t.description}</p>
                    <p className="text-xs font-mono text-muted-foreground mt-0.5">{t.endpoint}</p>
                  </div>
                </div>
                <Button
                  className={t.color}
                  disabled={isRunning}
                  onClick={() => trigger(t.endpoint, t.label)}
                >
                  {isRunning ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <PlayCircle className="h-4 w-4 mr-2" />
                  )}
                  Run Now
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Youtube className="h-4 w-4 text-rose-500" /> Quick Reference
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Cron Secret:</span>
            <code className="font-mono text-xs bg-muted px-2 py-0.5 rounded">{CRON_SECRET}</code>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Auth Methods:</span>
            <span className="text-xs">Body <code>{"{secret}"}</code> · Header <code>Authorization: Bearer</code> · Query <code>?secret=</code></span>
          </div>
          <Separator className="my-2" />
          <p className="text-xs text-muted-foreground">
            For automated scheduling, configure these endpoints in your cron service (e.g. Vercel Cron, EasyCron).
            Recommended: every 30 minutes for auto-reply, every 2 hours for text posts, every 4 hours for photo posts.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

// ============================================================
// HOME SECTIONS TAB (drag-drop reorder + edit titles)
// ============================================================

interface HomeSectionItem {
  id: string;
  sectionKey: string;
  badgeText: string;
  title: string;
  subtitle: string;
  order: number;
  isActive: boolean;
}

const SECTION_KEY_LABELS: Record<string, string> = {
  salary: "💰 Salary / Cash Proof",
  video: "🎬 Video Proof",
  community: "💬 Community",
};

function HomeSectionsTab() {
  const [sections, setSections] = useState<HomeSectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ badgeText: "", title: "", subtitle: "" });
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ sections: HomeSectionItem[] }>("/api/admin/home-sections");
      setSections(data.sections);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load sections");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startEdit = (s: HomeSectionItem) => {
    setEditingId(s.id);
    setEditForm({ badgeText: s.badgeText, title: s.title, subtitle: s.subtitle });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ badgeText: "", title: "", subtitle: "" });
  };

  const saveEdit = async (id: string) => {
    setSaving(true);
    try {
      await api("/api/admin/home-sections", {
        method: "PUT",
        body: JSON.stringify({ id, ...editForm }),
      });
      toast.success("Section updated");
      cancelEdit();
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (s: HomeSectionItem) => {
    try {
      await api("/api/admin/home-sections", {
        method: "PUT",
        body: JSON.stringify({ id: s.id, isActive: !s.isActive }),
      });
      toast.success(s.isActive ? "Section hidden" : "Section shown");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to toggle");
    }
  };

  // Drag-drop reorder using native HTML5 drag events
  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    setDragOverIndex(index);
  };

  const handleDrop = async (index: number) => {
    if (draggedIndex === null || draggedIndex === index) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }
    const reordered = [...sections];
    const [moved] = reordered.splice(draggedIndex, 1);
    reordered.splice(index, 0, moved);
    setSections(reordered);
    setDraggedIndex(null);
    setDragOverIndex(null);

    // Persist new order
    try {
      await api("/api/admin/home-sections", {
        method: "POST",
        body: JSON.stringify({ orderedIds: reordered.map((s) => s.id) }),
      });
      toast.success("Section order saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save order");
      await load();
    }
  };

  const moveUp = async (index: number) => {
    if (index === 0) return;
    const reordered = [...sections];
    [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
    setSections(reordered);
    try {
      await api("/api/admin/home-sections", {
        method: "POST",
        body: JSON.stringify({ orderedIds: reordered.map((s) => s.id) }),
      });
      toast.success("Section moved up");
    } catch {
      await load();
    }
  };

  const moveDown = async (index: number) => {
    if (index === sections.length - 1) return;
    const reordered = [...sections];
    [reordered[index], reordered[index + 1]] = [reordered[index + 1], reordered[index]];
    setSections(reordered);
    try {
      await api("/api/admin/home-sections", {
        method: "POST",
        body: JSON.stringify({ orderedIds: reordered.map((s) => s.id) }),
      });
      toast.success("Section moved down");
    } catch {
      await load();
    }
  };

  if (loading) return <LoadingState message="Loading home sections..." />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Home Sections</h1>
        <p className="text-sm text-muted-foreground">
          Drag to reorder the sections shown on the homepage. Edit the badge text,
          title, and subtitle to make them catchy and engaging for users.
        </p>
      </div>

      <Card className="border-amber-500/20 bg-amber-500/5">
        <CardContent className="p-4">
          <div className="flex items-start gap-2">
            <Sparkles className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
            <p className="text-xs text-muted-foreground">
              <strong>Tip:</strong> Use psychologically engaging titles to build
              trust and excitement. The order here determines which section users
              see first on the homepage. Changes are live instantly.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {sections.map((s, index) => (
          <Card
            key={s.id}
            draggable
            onDragStart={() => handleDragStart(index)}
            onDragOver={(e) => handleDragOver(e, index)}
            onDrop={() => handleDrop(index)}
            onDragEnd={() => { setDraggedIndex(null); setDragOverIndex(null); }}
            className={[
              "transition-all",
              draggedIndex === index ? "opacity-40" : "",
              dragOverIndex === index ? "ring-2 ring-primary border-primary" : "",
            ].join(" ")}
          >
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                {/* Drag handle + order */}
                <div className="flex flex-col items-center gap-1 pt-1">
                  <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab active:cursor-grabbing" />
                  <span className="text-xs font-bold text-muted-foreground">#{index + 1}</span>
                </div>

                <div className="flex-1 min-w-0">
                  {editingId === s.id ? (
                    <div className="space-y-3">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Badge Text</Label>
                        <Input
                          value={editForm.badgeText}
                          onChange={(e) => setEditForm({ ...editForm, badgeText: e.target.value })}
                          placeholder="e.g. 💰 নগদ প্রমাণ"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Title</Label>
                        <Input
                          value={editForm.title}
                          onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                          placeholder="Section heading"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Subtitle</Label>
                        <Textarea
                          value={editForm.subtitle}
                          onChange={(e) => setEditForm({ ...editForm, subtitle: e.target.value })}
                          placeholder="Section description"
                          rows={2}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => saveEdit(s.id)} disabled={saving}>
                          {saving ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                          Save
                        </Button>
                        <Button size="sm" variant="outline" onClick={cancelEdit}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="secondary" className="text-xs">
                          {SECTION_KEY_LABELS[s.sectionKey] || s.sectionKey}
                        </Badge>
                        {!s.isActive && (
                          <Badge variant="destructive" className="text-xs">Hidden</Badge>
                        )}
                      </div>
                      <p className="text-sm font-semibold mb-0.5">{s.badgeText}</p>
                      <p className="font-bold text-base mb-1">{s.title}</p>
                      <p className="text-sm text-muted-foreground">{s.subtitle}</p>
                    </div>
                  )}
                </div>

                {editingId !== s.id && (
                  <div className="flex flex-col gap-1">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => moveUp(index)} disabled={index === 0}>
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => moveDown(index)} disabled={index === sections.length - 1}>
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {editingId !== s.id && (
                  <div className="flex flex-col gap-1">
                    <Button size="sm" variant="outline" onClick={() => startEdit(s)}>
                      <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => toggleActive(s)}>
                      {s.isActive ? <><Eye className="h-3.5 w-3.5 mr-1" /> Hide</> : <><Eye className="h-3.5 w-3.5 mr-1" /> Show</>}
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// CONTACT METHODS TAB (CRUD + reorder)
// ============================================================

interface ContactMethodItem {
  id: string;
  type: string;
  label: string;
  value: string;
  href: string;
  icon: string;
  isActive: boolean;
  order: number;
}

const CONTACT_TYPES = [
  { value: "WHATSAPP", label: "WhatsApp", icon: "MessageCircle" },
  { value: "MESSENGER", label: "Messenger", icon: "MessageCircle" },
  { value: "TELEGRAM", label: "Telegram", icon: "Send" },
  { value: "IMO", label: "IMO", icon: "Phone" },
  { value: "FACEBOOK", label: "Facebook", icon: "MessageCircle" },
  { value: "EMAIL", label: "Email", icon: "Mail" },
  { value: "PHONE", label: "Phone", icon: "Phone" },
];

const CONTACT_TYPE_PLACEHOLDERS: Record<string, { value: string; href: string }> = {
  WHATSAPP: { value: "+8801700000000", href: "https://wa.me/8801700000000" },
  MESSENGER: { value: "username", href: "https://m.me/username" },
  TELEGRAM: { value: "@username", href: "https://t.me/username" },
  IMO: { value: "+8801700000000", href: "imo:+8801700000000" },
  FACEBOOK: { value: "page name", href: "https://facebook.com/pagename" },
  EMAIL: { value: "support@example.com", href: "mailto:support@example.com" },
  PHONE: { value: "+8801700000000", href: "tel:+8801700000000" },
};

function ContactMethodsTab() {
  const [methods, setMethods] = useState<ContactMethodItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newMethod, setNewMethod] = useState({ type: "WHATSAPP", label: "", value: "", href: "" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ label: "", value: "", href: "" });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ methods: ContactMethodItem[] }>("/api/admin/contact-methods");
      setMethods(data.methods);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load contact methods");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    if (!newMethod.type) {
      toast.error("Please select a type");
      return;
    }
    setSaving(true);
    const placeholder = CONTACT_TYPE_PLACEHOLDERS[newMethod.type] || { value: "", href: "" };
    try {
      await api("/api/admin/contact-methods", {
        method: "PUT",
        body: JSON.stringify({
          type: newMethod.type,
          label: newMethod.label || CONTACT_TYPES.find((t) => t.value === newMethod.type)?.label || newMethod.type,
          value: newMethod.value || placeholder.value,
          href: newMethod.href || placeholder.href,
          icon: CONTACT_TYPES.find((t) => t.value === newMethod.type)?.icon || "MessageCircle",
        }),
      });
      toast.success("Contact method added");
      setNewMethod({ type: "WHATSAPP", label: "", value: "", href: "" });
      setShowAdd(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to add");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (m: ContactMethodItem) => {
    setEditingId(m.id);
    setEditForm({ label: m.label, value: m.value, href: m.href });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ label: "", value: "", href: "" });
  };

  const saveEdit = async (id: string) => {
    setSaving(true);
    try {
      await api("/api/admin/contact-methods", {
        method: "PUT",
        body: JSON.stringify({ id, ...editForm }),
      });
      toast.success("Contact method updated");
      cancelEdit();
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this contact method?")) return;
    try {
      await api("/api/admin/contact-methods", {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      toast.success("Contact method deleted");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete");
    }
  };

  const toggleActive = async (m: ContactMethodItem) => {
    try {
      await api("/api/admin/contact-methods", {
        method: "PUT",
        body: JSON.stringify({ id: m.id, isActive: !m.isActive }),
      });
      toast.success(m.isActive ? "Method hidden" : "Method shown");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to toggle");
    }
  };

  const moveUp = async (index: number) => {
    if (index === 0) return;
    const reordered = [...methods];
    [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
    setMethods(reordered);
    try {
      await api("/api/admin/contact-methods", {
        method: "POST",
        body: JSON.stringify({ orderedIds: reordered.map((m) => m.id) }),
      });
    } catch {
      await load();
    }
  };

  const moveDown = async (index: number) => {
    if (index === methods.length - 1) return;
    const reordered = [...methods];
    [reordered[index], reordered[index + 1]] = [reordered[index + 1], reordered[index]];
    setMethods(reordered);
    try {
      await api("/api/admin/contact-methods", {
        method: "POST",
        body: JSON.stringify({ orderedIds: reordered.map((m) => m.id) }),
      });
    } catch {
      await load();
    }
  };

  if (loading) return <LoadingState message="Loading contact methods..." />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Contact Methods</h1>
          <p className="text-sm text-muted-foreground">
            Manage the contact channels shown on the Contact page (WhatsApp, Messenger, Telegram, IMO, etc.)
          </p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="h-4 w-4 mr-1" /> Add Method
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Add New Contact Method</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Type</Label>
                <Select value={newMethod.type} onValueChange={(v) => setNewMethod({ ...newMethod, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CONTACT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Label (display name)</Label>
                <Input
                  value={newMethod.label}
                  onChange={(e) => setNewMethod({ ...newMethod, label: e.target.value })}
                  placeholder={CONTACT_TYPES.find((t) => t.value === newMethod.type)?.label || "Label"}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Value (number / username / ID)</Label>
                <Input
                  value={newMethod.value}
                  onChange={(e) => setNewMethod({ ...newMethod, value: e.target.value })}
                  placeholder={CONTACT_TYPE_PLACEHOLDERS[newMethod.type]?.value || ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Link (clickable URL)</Label>
                <Input
                  value={newMethod.href}
                  onChange={(e) => setNewMethod({ ...newMethod, href: e.target.value })}
                  placeholder={CONTACT_TYPE_PLACEHOLDERS[newMethod.type]?.href || ""}
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAdd} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
                Add
              </Button>
              <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {methods.map((m, index) => (
          <Card key={m.id} className={!m.isActive ? "opacity-60" : ""}>
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex flex-col items-center gap-1 pt-1">
                  <span className="text-xs font-bold text-muted-foreground">#{index + 1}</span>
                </div>

                <div className="flex-1 min-w-0">
                  {editingId === m.id ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Label</Label>
                          <Input value={editForm.label} onChange={(e) => setEditForm({ ...editForm, label: e.target.value })} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Value</Label>
                          <Input value={editForm.value} onChange={(e) => setEditForm({ ...editForm, value: e.target.value })} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Link</Label>
                          <Input value={editForm.href} onChange={(e) => setEditForm({ ...editForm, href: e.target.value })} />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => saveEdit(m.id)} disabled={saving}>
                          {saving ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                          Save
                        </Button>
                        <Button size="sm" variant="outline" onClick={cancelEdit}>Cancel</Button>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="secondary" className="text-xs">{m.type}</Badge>
                        {!m.isActive && <Badge variant="destructive" className="text-xs">Hidden</Badge>}
                      </div>
                      <p className="font-semibold">{m.label}</p>
                      <p className="text-sm text-muted-foreground break-all">{m.value}</p>
                      <p className="text-xs text-muted-foreground break-all mt-0.5">
                        <Link2 className="h-3 w-3 inline mr-1" />{m.href}
                      </p>
                    </div>
                  )}
                </div>

                {editingId !== m.id && (
                  <div className="flex flex-col gap-1">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => moveUp(index)} disabled={index === 0}>
                      <ChevronUp className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => moveDown(index)} disabled={index === methods.length - 1}>
                      <ChevronDown className="h-4 w-4" />
                    </Button>
                  </div>
                )}

                {editingId !== m.id && (
                  <div className="flex flex-col gap-1">
                    <Button size="sm" variant="outline" onClick={() => startEdit(m)}>
                      <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                    </Button>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="flex-1" onClick={() => toggleActive(m)}>
                        {m.isActive ? "Hide" : "Show"}
                      </Button>
                      <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => handleDelete(m.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// TEAM MEMBERS TAB (CRUD)
// ============================================================

interface TeamMemberItem {
  id: string;
  name: string;
  role: string;
  bio: string;
  image: string | null;
  isActive: boolean;
  order: number;
}

function TeamTab() {
  const [members, setMembers] = useState<TeamMemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newMember, setNewMember] = useState({ name: "", role: "", bio: "", image: "", isActive: true });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", role: "", bio: "", image: "", isActive: true });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ members: TeamMemberItem[] }>("/api/admin/team");
      setMembers(data.members);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load team members");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    if (!newMember.name.trim()) {
      toast.error("নাম আবশ্যক");
      return;
    }
    if (!newMember.role.trim()) {
      toast.error("পদবি আবশ্যক");
      return;
    }
    setSaving(true);
    try {
      await api("/api/admin/team", {
        method: "POST",
        body: JSON.stringify({
          name: newMember.name,
          role: newMember.role,
          bio: newMember.bio,
          image: newMember.image || undefined,
          isActive: newMember.isActive,
        }),
      });
      toast.success("টিম মেম্বার যোগ হয়েছে");
      setNewMember({ name: "", role: "", bio: "", image: "", isActive: true });
      setShowAdd(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "যোগ করতে ব্যর্থ");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (m: TeamMemberItem) => {
    setEditingId(m.id);
    setEditForm({ name: m.name, role: m.role, bio: m.bio, image: m.image || "", isActive: m.isActive });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ name: "", role: "", bio: "", image: "", isActive: true });
  };

  const saveEdit = async (id: string) => {
    setSaving(true);
    try {
      await api("/api/admin/team", {
        method: "PUT",
        body: JSON.stringify({
          id,
          name: editForm.name,
          role: editForm.role,
          bio: editForm.bio,
          image: editForm.image || null,
          isActive: editForm.isActive,
        }),
      });
      toast.success("টিম মেম্বার আপডেট হয়েছে");
      cancelEdit();
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ ব্যর্থ");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("এই টিম মেম্বার ডিলিট করবেন?")) return;
    try {
      await api("/api/admin/team", {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      toast.success("টিম মেম্বার ডিলিট হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ডিলিট ব্যর্থ");
    }
  };

  const toggleActive = async (m: TeamMemberItem) => {
    try {
      await api("/api/admin/team", {
        method: "PUT",
        body: JSON.stringify({ id: m.id, isActive: !m.isActive }),
      });
      toast.success(m.isActive ? "মেম্বার লুকানো হয়েছে" : "মেম্বার দৃশ্যমান হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "টগল ব্যর্থ");
    }
  };

  if (loading) return <LoadingState message="টিম মেম্বার লোড হচ্ছে..." />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Team Members</h1>
          <p className="text-sm text-muted-foreground">
            About পেজে প্রদর্শিত টিম মেম্বারদের পরিচালনা করুন।
          </p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="h-4 w-4 mr-1" /> Add Member
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">নতুন টিম মেম্বার যোগ করুন</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">নাম *</Label>
                <Input
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  placeholder="পুরো নাম"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">পদবি *</Label>
                <Input
                  value={newMember.role}
                  onChange={(e) => setNewMember({ ...newMember, role: e.target.value })}
                  placeholder="যেমন: Founder & CEO"
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs">সংক্ষিপ্ত পরিচিতি (Bio)</Label>
                <Textarea
                  value={newMember.bio}
                  onChange={(e) => setNewMember({ ...newMember, bio: e.target.value })}
                  placeholder="কয়েক লাইনে পরিচয়"
                  rows={3}
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs">ছবি URL (ঐচ্ছিক)</Label>
                <Input
                  value={newMember.image}
                  onChange={(e) => setNewMember({ ...newMember, image: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div className="flex items-center gap-2 md:col-span-2">
                <Switch
                  checked={newMember.isActive}
                  onCheckedChange={(v) => setNewMember({ ...newMember, isActive: v })}
                />
                <Label className="text-xs">দৃশ্যমান (Active)</Label>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAdd} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
                Add
              </Button>
              <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {members.length === 0 ? (
        <EmptyState message="কোনো টিম মেম্বার নেই। উপরের Add Member বাটনে ক্লিক করে যোগ করুন।" icon={<Users className="h-6 w-6 opacity-50" />} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {members.map((m, index) => (
            <Card key={m.id} className={!m.isActive ? "opacity-60" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <span className="text-xs font-bold text-muted-foreground pt-1">#{index + 1}</span>
                  <Avatar className="h-12 w-12 shrink-0">
                    {m.image ? <AvatarImage src={m.image} alt={m.name} /> : null}
                    <AvatarFallback className={getAvatarColor(m.name)}>{generateAvatar(m.name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    {editingId === m.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 gap-2">
                          <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder="নাম" />
                          <Input value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} placeholder="পদবি" />
                          <Textarea value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} placeholder="Bio" rows={2} />
                          <Input value={editForm.image} onChange={(e) => setEditForm({ ...editForm, image: e.target.value })} placeholder="ছবি URL" />
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={editForm.isActive}
                              onCheckedChange={(v) => setEditForm({ ...editForm, isActive: v })}
                            />
                            <Label className="text-xs">দৃশ্যমান</Label>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => saveEdit(m.id)} disabled={saving}>
                            {saving ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                            Save
                          </Button>
                          <Button size="sm" variant="outline" onClick={cancelEdit}>Cancel</Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <p className="font-semibold">{m.name}</p>
                          {!m.isActive && <Badge variant="destructive" className="text-xs">Hidden</Badge>}
                        </div>
                        <p className="text-sm text-primary font-medium">{m.role}</p>
                        {m.bio && <p className="text-xs text-muted-foreground mt-1 line-clamp-3">{m.bio}</p>}
                      </div>
                    )}
                  </div>
                  {editingId !== m.id && (
                    <div className="flex flex-col gap-1 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => startEdit(m)}>
                        <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => toggleActive(m)}>
                        {m.isActive ? "Hide" : "Show"}
                      </Button>
                      <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => handleDelete(m.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// TESTIMONIALS TAB (CRUD)
// ============================================================

interface TestimonialItem {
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

function TestimonialsTab() {
  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newItem, setNewItem] = useState({
    name: "", role: "", district: "", content: "", rating: 5, image: "", isActive: true,
  });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: "", role: "", district: "", content: "", rating: 5, image: "", isActive: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ testimonials: TestimonialItem[] }>("/api/admin/testimonials");
      setItems(data.testimonials);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load testimonials");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async () => {
    if (!newItem.name.trim()) {
      toast.error("নাম আবশ্যক");
      return;
    }
    if (!newItem.content.trim()) {
      toast.error("মন্তব্য আবশ্যক");
      return;
    }
    setSaving(true);
    try {
      await api("/api/admin/testimonials", {
        method: "POST",
        body: JSON.stringify({
          name: newItem.name,
          role: newItem.role,
          district: newItem.district || undefined,
          content: newItem.content,
          rating: newItem.rating,
          image: newItem.image || undefined,
          isActive: newItem.isActive,
        }),
      });
      toast.success("টেস্টিমোনিয়াল যোগ হয়েছে");
      setNewItem({ name: "", role: "", district: "", content: "", rating: 5, image: "", isActive: true });
      setShowAdd(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "যোগ করতে ব্যর্থ");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (t: TestimonialItem) => {
    setEditingId(t.id);
    setEditForm({
      name: t.name,
      role: t.role,
      district: t.district || "",
      content: t.content,
      rating: t.rating,
      image: t.image || "",
      isActive: t.isActive,
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm({ name: "", role: "", district: "", content: "", rating: 5, image: "", isActive: true });
  };

  const saveEdit = async (id: string) => {
    setSaving(true);
    try {
      await api("/api/admin/testimonials", {
        method: "PUT",
        body: JSON.stringify({
          id,
          name: editForm.name,
          role: editForm.role,
          district: editForm.district || null,
          content: editForm.content,
          rating: editForm.rating,
          image: editForm.image || null,
          isActive: editForm.isActive,
        }),
      });
      toast.success("টেস্টিমোনিয়াল আপডেট হয়েছে");
      cancelEdit();
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ ব্যর্থ");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("এই টেস্টিমোনিয়াল ডিলিট করবেন?")) return;
    try {
      await api("/api/admin/testimonials", {
        method: "DELETE",
        body: JSON.stringify({ id }),
      });
      toast.success("টেস্টিমোনিয়াল ডিলিট হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ডিলিট ব্যর্থ");
    }
  };

  const toggleActive = async (t: TestimonialItem) => {
    try {
      await api("/api/admin/testimonials", {
        method: "PUT",
        body: JSON.stringify({ id: t.id, isActive: !t.isActive }),
      });
      toast.success(t.isActive ? "টেস্টিমোনিয়াল লুকানো হয়েছে" : "টেস্টিমোনিয়াল দৃশ্যমান হয়েছে");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "টগল ব্যর্থ");
    }
  };

  if (loading) return <LoadingState message="টেস্টিমোনিয়াল লোড হচ্ছে..." />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Testimonials</h1>
          <p className="text-sm text-muted-foreground">
            হোম পেজে প্রদর্শিত কর্মীদের অভিজ্ঞতা পরিচালনা করুন।
          </p>
        </div>
        <Button onClick={() => setShowAdd(!showAdd)}>
          <Plus className="h-4 w-4 mr-1" /> Add Testimonial
        </Button>
      </div>

      {showAdd && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">নতুন টেস্টিমোনিয়াল যোগ করুন</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">নাম *</Label>
                <Input
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  placeholder="কর্মীর নাম"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">পদবি / ভূমিকা</Label>
                <Input
                  value={newItem.role}
                  onChange={(e) => setNewItem({ ...newItem, role: e.target.value })}
                  placeholder="যেমন: পার্সেল কর্মী"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">জেলা</Label>
                <Select value={newItem.district || "__none__"} onValueChange={(v) => setNewItem({ ...newItem, district: v === "__none__" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="জেলা নির্বাচন করুন" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">— কোনো জেলা নয় —</SelectItem>
                    {DISTRICTS.map((d) => (
                      <SelectItem key={d} value={d}>{d}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">রেটিং (১-৫)</Label>
                <Select value={String(newItem.rating)} onValueChange={(v) => setNewItem({ ...newItem, rating: Number(v) })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[5, 4, 3, 2, 1].map((r) => (
                      <SelectItem key={r} value={String(r)}>{r} তারা</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs">মন্তব্য *</Label>
                <Textarea
                  value={newItem.content}
                  onChange={(e) => setNewItem({ ...newItem, content: e.target.value })}
                  placeholder="কর্মীর অভিজ্ঞতা..."
                  rows={3}
                />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label className="text-xs">ছবি URL (ঐচ্ছিক)</Label>
                <Input
                  value={newItem.image}
                  onChange={(e) => setNewItem({ ...newItem, image: e.target.value })}
                  placeholder="https://..."
                />
              </div>
              <div className="flex items-center gap-2 md:col-span-2">
                <Switch
                  checked={newItem.isActive}
                  onCheckedChange={(v) => setNewItem({ ...newItem, isActive: v })}
                />
                <Label className="text-xs">দৃশ্যমান (Active)</Label>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAdd} disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
                Add
              </Button>
              <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState message="কোনো টেস্টিমোনিয়াল নেই। উপরের Add Testimonial বাটনে ক্লিক করে যোগ করুন।" icon={<Star className="h-6 w-6 opacity-50" />} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {items.map((t, index) => (
            <Card key={t.id} className={!t.isActive ? "opacity-60" : ""}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <span className="text-xs font-bold text-muted-foreground pt-1">#{index + 1}</span>
                  <Avatar className="h-10 w-10 shrink-0">
                    {t.image ? <AvatarImage src={t.image} alt={t.name} /> : null}
                    <AvatarFallback className={getAvatarColor(t.name)}>{generateAvatar(t.name)}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    {editingId === t.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 gap-2">
                          <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} placeholder="নাম" />
                          <Input value={editForm.role} onChange={(e) => setEditForm({ ...editForm, role: e.target.value })} placeholder="পদবি" />
                          <Select value={editForm.district || "__none__"} onValueChange={(v) => setEditForm({ ...editForm, district: v === "__none__" ? "" : v })}>
                            <SelectTrigger><SelectValue placeholder="জেলা" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__none__">— কোনো জেলা নয় —</SelectItem>
                              {DISTRICTS.map((d) => (
                                <SelectItem key={d} value={d}>{d}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Select value={String(editForm.rating)} onValueChange={(v) => setEditForm({ ...editForm, rating: Number(v) })}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {[5, 4, 3, 2, 1].map((r) => (
                                <SelectItem key={r} value={String(r)}>{r} তারা</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Textarea value={editForm.content} onChange={(e) => setEditForm({ ...editForm, content: e.target.value })} placeholder="মন্তব্য" rows={3} />
                          <Input value={editForm.image} onChange={(e) => setEditForm({ ...editForm, image: e.target.value })} placeholder="ছবি URL" />
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={editForm.isActive}
                              onCheckedChange={(v) => setEditForm({ ...editForm, isActive: v })}
                            />
                            <Label className="text-xs">দৃশ্যমান</Label>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => saveEdit(t.id)} disabled={saving}>
                            {saving ? <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" /> : <Check className="h-3.5 w-3.5 mr-1" />}
                            Save
                          </Button>
                          <Button size="sm" variant="outline" onClick={cancelEdit}>Cancel</Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <p className="font-semibold">{t.name}</p>
                          <div className="flex gap-0.5">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star key={i} className={`h-3 w-3 ${i < t.rating ? "fill-amber-400 text-amber-400" : "fill-muted text-muted-foreground/40"}`} />
                            ))}
                          </div>
                          {!t.isActive && <Badge variant="destructive" className="text-xs">Hidden</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground mb-1">
                          {t.role}{t.district ? ` · ${t.district}` : ""}
                        </p>
                        <div className="flex items-start gap-1.5 mt-1">
                          <Quote className="h-3.5 w-3.5 text-primary/40 shrink-0 mt-0.5" />
                          <p className="text-xs text-foreground/80 line-clamp-4 italic">{t.content}</p>
                        </div>
                      </div>
                    )}
                  </div>
                  {editingId !== t.id && (
                    <div className="flex flex-col gap-1 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => startEdit(t)}>
                        <Pencil className="h-3.5 w-3.5 mr-1" /> Edit
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => toggleActive(t)}>
                        {t.isActive ? "Hide" : "Show"}
                      </Button>
                      <Button size="sm" variant="ghost" className="text-rose-600" onClick={() => handleDelete(t.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
