"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Loader2,
  RefreshCw,
  Plus,
  Trash2,
  PlayCircle,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Zap,
  Link2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";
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
import { Collapsible, CollapsibleContent } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

// ============================================================
// Types — mirrors what /api/admin/api-dashboard returns
// ============================================================

interface ApiDef {
  apiType: string;
  label: string;
  description: string;
  method: "GET" | "POST";
  path: string;
  geminiKeyField: string;
  geminiKeyLabel: string;
  geminiKeyMasked: string;
  geminiKeySet: boolean;
}

interface SecretCreatedBy {
  id?: string;
  name?: string | null;
  email?: string | null;
}

interface ApiSecretRow {
  id: string;
  name: string | null;
  secret: string;
  apiType: string;
  expiresAt: string | null;
  isActive: boolean;
  useCount: number;
  lastUsedAt: string | null;
  createdAt: string;
  createdBy?: SecretCreatedBy | null;
}

interface DashboardData {
  baseUrl: string;
  masterSecret: string;
  apiTypes: string[];
  apis: ApiDef[];
  secrets: ApiSecretRow[];
  masterSecrets: ApiSecretRow[];
}

// ============================================================
// Constants
// ============================================================

const API_TYPE_PATH: Record<string, string> = {
  TEXT_POST: "/api/bot/text-post",
  PHOTO_POST: "/api/bot/photo-post",
  REPLY_REAL_USERS: "/api/bot/reply-real-users",
  AUTO_REPLY: "/api/bot/auto-reply",
  ALL: "/api/bot/text-post",
};

const API_TYPE_LABEL: Record<string, string> = {
  TEXT_POST: "Text Post",
  PHOTO_POST: "Photo Post",
  REPLY_REAL_USERS: "Reply Real Users",
  AUTO_REPLY: "Auto Reply",
  ALL: "ALL (master)",
};

type ValidityChoice = "1" | "2" | "3" | "unlimited";

// ============================================================
// Helpers
// ============================================================

async function apiFetch<T = unknown>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (data as { error?: string }).error ||
      `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return data as T;
}

function pathFor(apiType: string): string {
  return API_TYPE_PATH[apiType] || "/api/bot/text-post";
}

function buildCronUrl(
  baseUrl: string,
  apiType: string,
  secret: string
): string {
  const path = pathFor(apiType);
  return `${baseUrl}${path}?secret=${encodeURIComponent(secret)}`;
}

function maskSecret(secret: string): string {
  if (!secret) return "";
  if (secret.length <= 8) return secret.slice(0, 4) + "••••";
  return (
    secret.slice(0, 7) +
    "•".repeat(Math.max(4, Math.min(12, secret.length - 11))) +
    secret.slice(-4)
  );
}

function computeExpiry(choice: ValidityChoice): string | null {
  if (choice === "unlimited") return null;
  const days = Number(choice);
  const d = new Date();
  d.setDate(d.getDate() + days);
  // End of that day, local time
  d.setHours(23, 59, 59, 0);
  return d.toISOString();
}

type SecretStatus = "active" | "expiring" | "expired" | "inactive";

function secretStatus(row: ApiSecretRow): SecretStatus {
  if (!row.isActive) return "inactive";
  if (!row.expiresAt) return "active";
  const now = Date.now();
  const exp = new Date(row.expiresAt).getTime();
  if (exp < now) return "expired";
  // <2 days = expiring soon
  if (exp - now < 2 * 24 * 60 * 60 * 1000) return "expiring";
  return "active";
}

function formatExpiry(row: ApiSecretRow): string {
  if (!row.expiresAt) return "Never";
  try {
    return new Date(row.expiresAt).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return row.expiresAt;
  }
}

function formatLastUsed(row: ApiSecretRow): string {
  if (!row.lastUsedAt) return "—";
  try {
    const d = new Date(row.lastUsedAt);
    const diff = Date.now() - d.getTime();
    if (diff < 60_000) return "just now";
    if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
    if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
    return d.toLocaleDateString();
  } catch {
    return row.lastUsedAt;
  }
}

function statusBadge(status: SecretStatus) {
  const map: Record<
    SecretStatus,
    { label: string; className: string }
  > = {
    active: {
      label: "Active",
      className:
        "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
    },
    expiring: {
      label: "Expiring soon",
      className:
        "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400 border-amber-200 dark:border-amber-900",
    },
    expired: {
      label: "Expired",
      className:
        "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400 border-rose-200 dark:border-rose-900",
    },
    inactive: {
      label: "Inactive",
      className:
        "bg-zinc-100 text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400 border-zinc-200 dark:border-zinc-800",
    },
  };
  const s = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        s.className
      )}
    >
      {status === "active" && <Check className="h-3 w-3" />}
      {status === "expiring" && <Clock className="h-3 w-3" />}
      {status === "expired" && <AlertTriangle className="h-3 w-3" />}
      {status === "inactive" && <Clock className="h-3 w-3" />}
      {s.label}
    </span>
  );
}

function apiTypeBadge(apiType: string) {
  return (
    <Badge
      variant="outline"
      className="border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900 dark:bg-teal-950 dark:text-teal-300"
    >
      {API_TYPE_LABEL[apiType] || apiType}
    </Badge>
  );
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for non-secure contexts
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}

// ============================================================
// Small reusable copy-button
// ============================================================

function CopyButton({
  value,
  label = "কপি করুন",
  size = "sm",
  variant = "outline",
}: {
  value: string;
  label?: string;
  size?: "sm" | "default" | "icon";
  variant?: "outline" | "secondary" | "ghost";
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={cn(
        "shrink-0",
        copied &&
          "border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-400"
      )}
      onClick={async () => {
        const ok = await copyToClipboard(value);
        if (ok) {
          setCopied(true);
          toast.success("কপি হয়েছে");
          setTimeout(() => setCopied(false), 1500);
        } else {
          toast.error("কপি করতে ব্যর্থ");
        }
      }}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      {size !== "icon" && (
        <span className="ml-1">{copied ? "Copied" : label}</span>
      )}
    </Button>
  );
}

// ============================================================
// Sub-component: API card (Section A)
// ============================================================

function ApiCard({
  def,
  baseUrl,
  masterSecret,
  allSecrets,
  masterSecrets,
  onSaveKey,
}: {
  def: ApiDef;
  baseUrl: string;
  masterSecret: string;
  allSecrets: ApiSecretRow[];
  masterSecrets: ApiSecretRow[];
  onSaveKey: (field: string, value: string) => Promise<void>;
}) {
  const [keyValue, setKeyValue] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);

  // Secret selector for this API
  const eligibleSecrets = useMemo(() => {
    const direct = allSecrets.filter(
      (s) => s.apiType === def.apiType && s.isActive
    );
    return [...masterSecrets, ...direct];
  }, [allSecrets, masterSecrets, def.apiType]);

  const [selectedSecret, setSelectedSecret] = useState(masterSecret);

  // Keep selection valid
  useEffect(() => {
    if (!selectedSecret) setSelectedSecret(masterSecret);
  }, [masterSecret, selectedSecret]);

  const fullUrl = buildCronUrl(
    baseUrl,
    def.apiType,
    selectedSecret || masterSecret
  );

  const [testing, setTesting] = useState(false);
  const [testResult, setResult] = useState<string>("");
  const [testOpen, setTestOpen] = useState(false);

  const handleTest = async () => {
    setTesting(true);
    setResult("");
    setTestOpen(true);
    try {
      const res = await fetch(fullUrl);
      const txt = await res.text();
      let pretty = txt;
      try {
        pretty = JSON.stringify(JSON.parse(txt), null, 2);
      } catch {
        /* keep raw */
      }
      setResult(`HTTP ${res.status}\n\n${pretty}`);
    } catch (e) {
      setResult(
        `Error: ${e instanceof Error ? e.message : "Network request failed"}`
      );
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveKey(def.geminiKeyField, keyValue);
      setKeyValue("");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <CardTitle className="flex flex-wrap items-center gap-2 text-base">
              <span>{def.label}</span>
              <Badge
                variant="outline"
                className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
              >
                {def.method}
              </Badge>
              {apiTypeBadge(def.apiType)}
            </CardTitle>
            <CardDescription className="max-w-xl">
              {def.description}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 text-xs">
            {def.geminiKeySet ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400">
                <Check className="h-3 w-3" /> Key set
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-400">
                <AlertTriangle className="h-3 w-3" /> No key (uses default)
              </span>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Gemini key config */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">
            {def.geminiKeyLabel}
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Input
                type={showKey ? "text" : "password"}
                value={keyValue}
                onChange={(e) => setKeyValue(e.target.value)}
                placeholder={
                  def.geminiKeySet
                    ? `Current: ${def.geminiKeyMasked} — type new to replace`
                    : "AIza..."
                }
                className="pr-9 font-mono text-sm"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1 h-7 w-7 text-muted-foreground"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? "Hide key" : "Show key"}
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            <Button
              type="button"
              onClick={handleSave}
              disabled={saving || !keyValue.trim()}
              className="bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              <span className="ml-1">Save Key</span>
            </Button>
          </div>
        </div>

        {/* Full cron URL */}
        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Full cron URL</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex flex-1 flex-col gap-2">
              <Input
                readOnly
                value={fullUrl}
                className="bg-amber-50/60 font-mono text-xs dark:bg-amber-950/20"
              />
              <Select
                value={selectedSecret || masterSecret}
                onValueChange={setSelectedSecret}
              >
                <SelectTrigger className="h-8 w-full text-xs sm:w-72">
                  <SelectValue placeholder="Pick a secret" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={masterSecret}>
                    Master secret (env)
                  </SelectItem>
                  {eligibleSecrets.map((s) => (
                    <SelectItem key={s.id} value={s.secret}>
                      {s.name || "unnamed"} ·{" "}
                      {API_TYPE_LABEL[s.apiType] || s.apiType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex shrink-0 gap-2">
              <CopyButton value={fullUrl} label="Copy URL" />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTest}
                disabled={testing}
                className="border-teal-300 text-teal-700 hover:bg-teal-50 dark:border-teal-800 dark:text-teal-300 dark:hover:bg-teal-950"
              >
                {testing ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <PlayCircle className="h-3.5 w-3.5" />
                )}
                <span className="ml-1">Test run</span>
              </Button>
            </div>
          </div>

          {/* Test result */}
          <Collapsible open={testOpen} onOpenChange={setTestOpen}>
            <CollapsibleContent className="mt-2">
              <pre className="max-h-72 overflow-auto rounded-md border border-emerald-200 bg-emerald-50/40 p-3 text-xs dark:border-emerald-900 dark:bg-emerald-950/20">
                {testing ? "Running..." : testResult || "No result yet"}
              </pre>
            </CollapsibleContent>
          </Collapsible>

          <p className="text-xs text-muted-foreground">
            <Link2 className="mr-1 inline h-3 w-3" />
            Call this URL from any cron job (e.g. cron-job.org, GitHub Actions,
            cPanel). GET works for easy cron.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

// ============================================================
// Section B — Generate new secret
// ============================================================

function GenerateSecretCard({
  apiTypes,
  onCreated,
}: {
  apiTypes: string[];
  onCreated: () => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [apiType, setApiType] = useState<string>(apiTypes[0] || "TEXT_POST");
  const [validity, setValidity] = useState<ValidityChoice>("unlimited");
  const [customSecret, setCustomSecret] = useState("");
  const [creating, setCreating] = useState(false);
  const [newSecretUrl, setNewSecretUrl] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!name.trim()) {
      toast.error("নাম দিন (name required)");
      return;
    }
    if (customSecret && customSecret.length < 8) {
      toast.error("Custom secret কমপক্ষে ৮ অক্ষরের হতে হবে");
      return;
    }

    const body: Record<string, unknown> = {
      name: name.trim(),
      apiType,
      unlimited: validity === "unlimited",
    };
    if (validity !== "unlimited") {
      body.expiresAt = computeExpiry(validity);
    }
    if (customSecret.trim()) {
      body.customSecret = customSecret.trim();
    }

    setCreating(true);
    try {
      const res = await apiFetch<{ secret?: string; apiType?: string }>(
        "/api/admin/api-secrets",
        {
          method: "POST",
          body: JSON.stringify(body),
        }
      );
      toast.success("নতুন সিক্রেট তৈরি হয়েছে");
      setNewSecretUrl(
        buildCronUrl(
          window.location.origin,
          res.apiType || apiType,
          res.secret || customSecret
        )
      );
      setName("");
      setCustomSecret("");
      setValidity("unlimited");
      await onCreated();
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "সিক্রেট তৈরি করতে ব্যর্থ"
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Plus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          নতুন সিক্রেট তৈরি করুন
        </CardTitle>
        <CardDescription>
          Create a new API secret for cron jobs. Choose validity 1/2/3 days or
          unlimited.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ns-name">Name</Label>
            <Input
              id="ns-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. cron-job.org nightly"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ns-type">API Type</Label>
            <Select value={apiType} onValueChange={setApiType}>
              <SelectTrigger id="ns-type" className="w-full">
                <SelectValue placeholder="Pick type" />
              </SelectTrigger>
              <SelectContent>
                {apiTypes.map((t) => (
                  <SelectItem key={t} value={t}>
                    {API_TYPE_LABEL[t] || t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Validity</Label>
          <RadioGroup
            value={validity}
            onValueChange={(v) => setValidity(v as ValidityChoice)}
            className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          >
            {(
              [
                { v: "1", label: "1 day" },
                { v: "2", label: "2 days" },
                { v: "3", label: "3 days" },
                { v: "unlimited", label: "Unlimited" },
              ] as const
            ).map((opt) => (
              <label
                key={opt.v}
                htmlFor={`v-${opt.v}`}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm transition-colors",
                  validity === opt.v
                    ? "border-emerald-400 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                    : "border-input hover:bg-muted/50"
                )}
              >
                <RadioGroupItem
                  id={`v-${opt.v}`}
                  value={opt.v}
                  className="text-emerald-600"
                />
                <span className="font-medium">{opt.label}</span>
              </label>
            ))}
          </RadioGroup>
          <p className="text-xs text-muted-foreground">
            {validity === "unlimited"
              ? "This secret will never expire."
              : `Expires at end of ${validity} day${validity === "1" ? "" : "s"} (23:59:59 local time).`}
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ns-custom">Custom secret (optional)</Label>
          <Input
            id="ns-custom"
            value={customSecret}
            onChange={(e) => setCustomSecret(e.target.value)}
            placeholder="Leave blank to auto-generate pw_..."
            className="font-mono text-sm"
          />
          <p className="text-xs text-muted-foreground">
            Minimum 8 characters if provided.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleCreate}
          disabled={creating || !name.trim()}
          className="bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600"
        >
          {creating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4" />
          )}
          <span className="ml-1">Generate Secret</span>
        </Button>

        {newSecretUrl && (
          <div className="rounded-lg border border-emerald-300 bg-emerald-50/70 p-3 dark:border-emerald-800 dark:bg-emerald-950/30">
            <p className="mb-1 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              ✦ New secret URL (copy now):
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                readOnly
                value={newSecretUrl}
                className="bg-background font-mono text-xs"
              />
              <CopyButton value={newSecretUrl} label="Copy" />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================
// Section C — Secret row (mobile-friendly list-item)
// ============================================================

function SecretRow({
  row,
  baseUrl,
  onDelete,
  onToggle,
}: {
  row: ApiSecretRow;
  baseUrl: string;
  onDelete: (id: string) => Promise<void>;
  onToggle: (id: string, next: boolean) => Promise<void>;
}) {
  const [revealed, setRevealed] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const status = secretStatus(row);
  const fullUrl = buildCronUrl(baseUrl, row.apiType, row.secret);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await onDelete(row.id);
    } finally {
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onToggle(row.id, !row.isActive);
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="rounded-lg border bg-card p-3 shadow-xs transition-colors hover:bg-muted/30">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="truncate font-medium">
              {row.name || "unnamed"}
            </span>
            {apiTypeBadge(row.apiType)}
            {statusBadge(status)}
          </div>
          <div className="flex items-center gap-1.5">
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              {revealed ? row.secret : maskSecret(row.secret)}
            </code>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground"
              onClick={() => setRevealed((v) => !v)}
              aria-label={revealed ? "Hide secret" : "Reveal secret"}
            >
              {revealed ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Switch
              checked={row.isActive}
              onCheckedChange={handleToggle}
              disabled={toggling}
              aria-label="Toggle active"
            />
            <span className="text-xs text-muted-foreground">
              {toggling ? "..." : row.isActive ? "Active" : "Off"}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="h-8 w-8 border-rose-300 text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950"
            onClick={() => setConfirmOpen(true)}
            aria-label="Delete secret"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input
          readOnly
          value={fullUrl}
          className="bg-amber-50/60 font-mono text-xs dark:bg-amber-950/20"
        />
        <CopyButton value={fullUrl} label="Copy URL" />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>
          <Clock className="mr-1 inline h-3 w-3" />
          Expires:{" "}
          <span className="font-medium text-foreground">
            {formatExpiry(row)}
          </span>
        </span>
        <span>
          Uses:{" "}
          <span className="font-medium text-foreground">{row.useCount}</span>
        </span>
        <span>
          Last used:{" "}
          <span className="font-medium text-foreground">
            {formatLastUsed(row)}
          </span>
        </span>
        {row.createdBy && (
          <span>
            By:{" "}
            <span className="font-medium text-foreground">
              {row.createdBy.name || row.createdBy.email || "—"}
            </span>
          </span>
        )}
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>মুছুন এই সিক্রেট?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The secret{" "}
              <code className="font-mono">{row.name || "unnamed"}</code> will be
              permanently deleted and any cron job using it will fail.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-700 dark:hover:bg-rose-600"
            >
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              <span className="ml-1">মুছুন</span>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// ============================================================
// Master secret card
// ============================================================

function MasterSecretCard({
  baseUrl,
  masterSecret,
  masterSecrets,
  apis,
}: {
  baseUrl: string;
  masterSecret: string;
  masterSecrets: ApiSecretRow[];
  apis: ApiDef[];
}) {
  const [revealed, setRevealed] = useState(false);

  // The 4 distinct API paths (one per bot endpoint)
  const paths = useMemo(() => {
    return apis
      .filter((a) => a.apiType !== "ALL")
      .map((a) => ({
        apiType: a.apiType,
        label: a.label,
        path: a.path,
        url: buildCronUrl(baseUrl, a.apiType, masterSecret),
      }));
  }, [apis, baseUrl, masterSecret]);

  return (
    <Card className="border-amber-300 bg-amber-50/40 dark:border-amber-800 dark:bg-amber-950/10">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
          Master Secret
        </CardTitle>
        <CardDescription>
          The site-wide master secret from <code>CRON_SECRET</code> env var.
          Works for every bot API.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Input
              readOnly
              value={revealed ? masterSecret : maskSecret(masterSecret)}
              className="bg-background font-mono text-sm pr-9"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-1 top-1 h-7 w-7 text-muted-foreground"
              onClick={() => setRevealed((v) => !v)}
              aria-label={revealed ? "Hide" : "Reveal"}
            >
              {revealed ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </Button>
          </div>
          <CopyButton value={masterSecret} label="Copy secret" />
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {paths.map((p) => (
            <div
              key={p.apiType}
              className="rounded-md border border-amber-200 bg-background p-2 dark:border-amber-900"
            >
              <div className="mb-1 flex items-center gap-2">
                <span className="text-xs font-medium">{p.label}</span>
                {apiTypeBadge(p.apiType)}
              </div>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={p.url}
                  className="bg-amber-50/60 font-mono text-xs dark:bg-amber-950/20"
                />
                <CopyButton value={p.url} label="Copy" />
              </div>
            </div>
          ))}
        </div>

        {masterSecrets.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-semibold text-muted-foreground">
              Master secrets (ALL apiType) stored in DB:
            </p>
            {masterSecrets.map((s) => (
              <div
                key={s.id}
                className="rounded-md border bg-background p-2 text-sm"
              >
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="font-medium">{s.name || "unnamed"}</span>
                  {apiTypeBadge(s.apiType)}
                  {statusBadge(secretStatus(s))}
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={buildCronUrl(baseUrl, s.apiType, s.secret)}
                    className="bg-amber-50/60 font-mono text-xs dark:bg-amber-950/20"
                  />
                  <CopyButton
                    value={buildCronUrl(baseUrl, s.apiType, s.secret)}
                    label="Copy"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================
// Main component
// ============================================================

export function ApiKeysTab() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const d = await apiFetch<DashboardData>("/api/admin/api-dashboard");
      setData(d);
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Failed to load API dashboard";
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveKey = useCallback(
    async (field: string, value: string) => {
      try {
        await apiFetch("/api/admin/ai-settings", {
          method: "PUT",
          body: JSON.stringify({ [field]: value }),
        });
        toast.success("Gemini key saved");
        await load();
      } catch (e) {
        toast.error(
          e instanceof Error ? e.message : "Failed to save Gemini key"
        );
      }
    },
    [load]
  );

  const handleDeleteSecret = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/admin/api-secrets/${id}`, {
          method: "DELETE",
        });
        toast.success("সিক্রেট মুছে ফেলা হয়েছে");
        await load();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "মুছতে ব্যর্থ");
      }
    },
    [load]
  );

  const handleToggleSecret = useCallback(
    async (id: string, next: boolean) => {
      try {
        await apiFetch(`/api/admin/api-secrets/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ isActive: next }),
        });
        toast.success(next ? "Activated" : "Deactivated");
        await load();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Toggle failed");
      }
    },
    [load]
  );

  const allRows: ApiSecretRow[] = useMemo(() => {
    if (!data) return [];
    return [...data.secrets, ...data.masterSecrets];
  }, [data]);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle className="h-8 w-8 text-amber-600" />
        <p className="text-sm text-muted-foreground">
          {error || "No data available"}
        </p>
        <Button variant="outline" onClick={load}>
          <RefreshCw className="h-4 w-4 mr-2" /> Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <KeyRound className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
            API Keys
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage bot/cron API endpoints, per-API Gemini keys &amp; secret
            tokens.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load}>
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      {/* Section A — Bot / Cron API Dashboard */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">Bot / Cron API Dashboard</h2>
          <Badge
            variant="outline"
            className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-400"
          >
            {data.apis.length} APIs
          </Badge>
        </div>
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {data.apis.map((def) => (
            <ApiCard
              key={def.apiType}
              def={def}
              baseUrl={data.baseUrl}
              masterSecret={data.masterSecret}
              allSecrets={data.secrets}
              masterSecrets={data.masterSecrets}
              onSaveKey={handleSaveKey}
            />
          ))}
        </div>
      </section>

      {/* Section B — Generate new secret */}
      <GenerateSecretCard apiTypes={data.apiTypes} onCreated={load} />

      {/* Section C — Master secret + existing secrets */}
      <section className="space-y-3">
        <MasterSecretCard
          baseUrl={data.baseUrl}
          masterSecret={data.masterSecret}
          masterSecrets={data.masterSecrets}
          apis={data.apis}
        />

        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">Existing Secrets</h2>
          <Badge
            variant="outline"
            className="border-teal-200 bg-teal-50 text-teal-700 dark:border-teal-900 dark:bg-teal-950 dark:text-teal-300"
          >
            {allRows.length} total
          </Badge>
        </div>

        {allRows.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-muted-foreground">
              No API secrets generated yet. Create one above.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {allRows.map((row) => (
              <SecretRow
                key={row.id}
                row={row}
                baseUrl={data.baseUrl}
                onDelete={handleDeleteSecret}
                onToggle={handleToggleSecret}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default ApiKeysTab;
