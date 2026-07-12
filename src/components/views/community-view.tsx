"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { useSession } from "next-auth/react";
import {
  Heart,
  MessageCircle,
  ImagePlus,
  Send,
  MoreHorizontal,
  Flag,
  X,
  Loader2,
  CornerDownRight,
  BadgeCheck,
  MapPin,
  Users,
  Sparkles,
  RefreshCw,
  Maximize2,
  Info,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { timeAgo, generateAvatar, getAvatarColor } from "@/lib/format";
import { navigateTo } from "@/lib/store";

// ---------------- Types ----------------

interface Author {
  id: string;
  name: string;
  image: string | null;
  district: string | null;
  isBot: boolean;
  role?: string;
}

interface PostImage {
  id: string;
  imageUrl: string;
  altText: string | null;
  position: number;
}

interface Post {
  id: string;
  content: string;
  createdAt: string;
  status: string;
  isBotPost: boolean;
  likeCount: number;
  commentCount: number;
  hasLiked: boolean;
  author: Author;
  images: PostImage[];
  message?: string;
}

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  isBot: boolean;
  likeCount: number;
  hasLiked: boolean;
  author: Author;
  replies: Comment[];
  message?: string;
}

// ---------------- Constants ----------------

const PAGE_SIZE = 10;
const MAX_IMAGES = 4;
const MAX_CONTENT = 2000;
const MAX_COMMENT = 500;
const MAX_GUEST_NAME = 40;
const GUEST_TOKEN_KEY = "pw_guest_token";
const GUEST_NAME_KEY = "pw_guest_name";
const REPORT_REASONS = [
  "Spam or scam attempt",
  "Harassment or hate speech",
  "Misleading or false information",
  "Inappropriate or offensive content",
  "Something else",
];

// ---------------- Guest identity helpers ----------------

/**
 * Adds `guestToken` to a JSON POST body when the user is not authenticated.
 */
function withGuestToken<T extends Record<string, unknown>>(
  body: T,
  isAuth: boolean,
  token: string | null
): T {
  if (isAuth || !token) return body;
  return { ...body, guestToken: token };
}

/**
 * Appends `?guestToken=` (or `&guestToken=`) to a URL when the user is not
 * authenticated. No-op for authenticated users.
 */
function withGuestTokenQuery(
  path: string,
  isAuth: boolean,
  token: string | null
): string {
  if (isAuth || !token) return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}guestToken=${encodeURIComponent(token)}`;
}

interface GuestIdentity {
  guestToken: string | null;
  guestName: string | null;
  /** True once the guest identity is loaded (or the user is authenticated). */
  ready: boolean;
  reMint: () => Promise<string | null>;
  setNameAndMint: (name: string) => Promise<string | null>;
}

/**
 * Reads / mints a guest identity from localStorage. When the user is
 * authenticated, this is a no-op (returns ready=true). When unauthenticated
 * and no token is stored, mints one via POST /api/auth/guest.
 *
 * `ready` is derived as `authenticated || guestLoaded` to satisfy the
 * `react-hooks/set-state-in-effect` lint rule (all setState calls happen
 * inside an async IIFE, never synchronously in the effect body).
 */
function useGuestIdentity(authenticated: boolean): GuestIdentity {
  const [guestToken, setGuestToken] = useState<string | null>(null);
  const [guestName, setGuestName] = useState<string | null>(null);
  const [guestLoaded, setGuestLoaded] = useState(false);

  const ready = authenticated || guestLoaded;

  const mint = useCallback(
    async (opts?: { name?: string; existingToken?: string | null }): Promise<string | null> => {
      try {
        const res = await fetch("/api/auth/guest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            guestToken: opts?.existingToken || undefined,
            name: opts?.name || undefined,
          }),
        });
        if (!res.ok) return null;
        const data = await res.json();
        const token: string | undefined = data.guestToken;
        const nm: string | undefined = data.name;
        if (token) {
          try {
            localStorage.setItem(GUEST_TOKEN_KEY, token);
          } catch {
            /* ignore quota errors */
          }
          setGuestToken(token);
        }
        if (nm) {
          try {
            localStorage.setItem(GUEST_NAME_KEY, nm);
          } catch {
            /* ignore */
          }
          setGuestName(nm);
        }
        return token ?? null;
      } catch {
        return null;
      }
    },
    []
  );

  // On mount (or when auth flips): load stored token, or mint one if absent
  // and the user is unauthenticated. All setState happens inside the IIFE.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let storedToken: string | null = null;
      let storedName: string | null = null;
      try {
        storedToken = localStorage.getItem(GUEST_TOKEN_KEY);
        storedName = localStorage.getItem(GUEST_NAME_KEY);
      } catch {
        /* ignore */
      }

      if (storedToken) {
        if (!cancelled) {
          setGuestToken(storedToken);
          if (storedName) setGuestName(storedName);
          setGuestLoaded(true);
        }
        return;
      }

      if (authenticated) {
        if (!cancelled) setGuestLoaded(true);
        return;
      }

      // Unauthenticated + no stored token: mint a fresh guest identity.
      await mint();
      if (!cancelled) setGuestLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [authenticated, mint]);

  const reMint = useCallback(async (): Promise<string | null> => {
    return await mint();
  }, [mint]);

  const setNameAndMint = useCallback(
    async (name: string): Promise<string | null> => {
      const trimmed = name.trim();
      if (!trimmed) return null;
      const existingToken =
        guestToken ||
        (typeof window !== "undefined"
          ? (() => {
              try {
                return localStorage.getItem(GUEST_TOKEN_KEY);
              } catch {
                return null;
              }
            })()
          : null);
      // Stash the name immediately so the UI can update optimistically
      try {
        localStorage.setItem(GUEST_NAME_KEY, trimmed);
      } catch {
        /* ignore */
      }
      setGuestName(trimmed);
      return await mint({ name: trimmed, existingToken });
    },
    [guestToken, mint]
  );

  return { guestToken, guestName, ready, reMint, setNameAndMint };
}

// ---------------- Main Component ----------------

export function CommunityView() {
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;
  const { guestToken, guestName, ready, reMint, setNameAndMint } =
    useGuestIdentity(isAuthenticated);

  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [nextCursor, setNextCursor] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadingMoreRef = useRef(false);

  // Fetch initial posts
  const fetchPosts = useCallback(
    async (reset = false) => {
      if (reset) {
        setLoading(true);
        setError(null);
      }
      try {
        const url = withGuestTokenQuery(
          `/api/community/posts?limit=${PAGE_SIZE}`,
          isAuthenticated,
          guestToken
        );
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to fetch posts");
        const data = await res.json();
        setPosts(data.posts || []);
        setNextCursor(data.nextCursor ?? null);
      } catch (err) {
        console.error("[CommunityView] fetchPosts", err);
        setError("Unable to load community posts. Please try again.");
      } finally {
        setLoading(false);
        setLoadingMore(false);
        loadingMoreRef.current = false;
      }
    },
    [isAuthenticated, guestToken]
  );

  // Fetch more posts (infinite scroll)
  const fetchMore = useCallback(async () => {
    if (loadingMoreRef.current || !nextCursor) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const base = `/api/community/posts?limit=${PAGE_SIZE}&cursor=${encodeURIComponent(
        nextCursor
      )}`;
      const url = withGuestTokenQuery(base, isAuthenticated, guestToken);
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to fetch more posts");
      const data = await res.json();
      setPosts((prev) => {
        // De-dup by id in case cursor overlap
        const existing = new Set(prev.map((p) => p.id));
        const merged = [
          ...prev,
          ...(data.posts || []).filter((p: Post) => !existing.has(p.id)),
        ];
        return merged;
      });
      setNextCursor(data.nextCursor ?? null);
    } catch (err) {
      console.error("[CommunityView] fetchMore", err);
      toast.error("Could not load more posts.");
    } finally {
      setLoadingMore(false);
      loadingMoreRef.current = false;
    }
  }, [nextCursor, isAuthenticated, guestToken]);

  // Initial load — wait until guest identity is ready so hasLiked etc. are correct
  useEffect(() => {
    if (!ready) return;
    fetchPosts(true);
  }, [fetchPosts, ready]);

  // Scroll to a specific post when navigated from a notification
  // (hash like "#community?post=xxx")
  const scrollToPost = useCallback(() => {
    if (posts.length === 0) return;
    const hash = window.location.hash;
    const match = hash.match(/\?post=([a-zA-Z0-9]+)/);
    if (!match) return;
    const targetPostId = match[1];
    let attempts = 0;
    const tryScroll = () => {
      attempts++;
      const el = document.querySelector(`[data-post-id="${targetPostId}"]`) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ring-2", "ring-emerald-500");
        setTimeout(() => el.classList.remove("ring-2", "ring-emerald-500"), 3000);
      } else if (attempts < 20) {
        // Post not loaded yet — retry (infinite scroll may need to load it)
        setTimeout(tryScroll, 500);
      }
    };
    setTimeout(tryScroll, 300);
  }, [posts]);

  // Trigger on posts load + on hashchange (notification click while already on community)
  useEffect(() => {
    scrollToPost();
  }, [scrollToPost]);

  useEffect(() => {
    const onHashChange = () => scrollToPost();
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [scrollToPost]);

  // Infinite scroll observer
  useEffect(() => {
    if (!sentinelRef.current) return;
    const sentinel = sentinelRef.current;

    observerRef.current?.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && nextCursor && !loadingMoreRef.current) {
          fetchMore();
        }
      },
      { rootMargin: "400px 0px" }
    );
    observerRef.current.observe(sentinel);
    return () => observerRef.current?.disconnect();
  }, [nextCursor, fetchMore]);

  // Handlers for updating posts state from child components
  const handlePostCreated = useCallback((post: Post) => {
    setPosts((prev) => [post, ...prev]);
  }, []);

  const handleLikeUpdate = useCallback(
    (postId: string, liked: boolean, likeCount: number) => {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, hasLiked: liked, likeCount } : p
        )
      );
    },
    []
  );

  const handleCommentCountUpdate = useCallback(
    (postId: string, delta: number) => {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, commentCount: Math.max(0, p.commentCount + delta) }
            : p
        )
      );
    },
    []
  );

  return (
    <div className="min-h-screen bg-gradient-to-b from-emerald-50/40 via-background to-background dark:from-emerald-950/10">
      <div className="max-w-2xl mx-auto px-3 sm:px-4 py-6 sm:py-8">
        {/* Header */}
        <header className="mb-5 sm:mb-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Users className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight flex items-center gap-2">
                  Community
                  <Badge
                    variant="secondary"
                    className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hidden sm:inline-flex"
                  >
                    <Sparkles className="h-3 w-3 mr-1" />
                    Live
                  </Badge>
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Real stories from real workers
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-10 w-10 shrink-0"
              aria-label="Refresh feed"
              onClick={() => fetchPosts(true)}
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </header>

        {/* Composer */}
        <PostComposer
          isAuthenticated={isAuthenticated}
          ready={ready}
          guestToken={guestToken}
          guestName={guestName}
          onPostCreated={handlePostCreated}
          onSetNameAndMint={setNameAndMint}
          onReMintGuest={reMint}
        />

        {/* Feed */}
        <div className="mt-5 sm:mt-6 space-y-4">
          {loading ? (
            <FeedSkeleton />
          ) : error ? (
            <ErrorState message={error} onRetry={() => fetchPosts(true)} />
          ) : posts.length === 0 ? (
            <EmptyState />
          ) : (
            posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                isAuthenticated={isAuthenticated}
                onLikeUpdate={handleLikeUpdate}
                onCommentCountUpdate={handleCommentCountUpdate}
                guestToken={guestToken}
                onReMintGuest={reMint}
              />
            ))
          )}

          {/* Infinite scroll sentinel */}
          {!loading && !error && posts.length > 0 && (
            <div ref={sentinelRef} className="h-12 flex items-center justify-center">
              {loadingMore ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading more posts…
                </div>
              ) : !nextCursor ? (
                <p className="text-xs text-muted-foreground">
                  You&apos;ve reached the end
                </p>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------- Post Composer ----------------

interface PostComposerProps {
  isAuthenticated: boolean;
  ready: boolean;
  guestToken: string | null;
  guestName: string | null;
  onPostCreated: (post: Post) => void;
  onSetNameAndMint: (name: string) => Promise<string | null>;
  onReMintGuest: () => Promise<string | null>;
}

function PostComposer({
  isAuthenticated,
  ready,
  guestToken,
  guestName,
  onPostCreated,
  onSetNameAndMint,
  onReMintGuest,
}: PostComposerProps) {
  const { data: session } = useSession();
  const [content, setContent] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const guestNeedsName = !isAuthenticated && !guestName;

  // Cleanup preview URLs on unmount / change
  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
     
  }, []);

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (selectedFiles.length + files.length > MAX_IMAGES) {
      toast.error(`You can attach up to ${MAX_IMAGES} images.`);
      e.target.value = "";
      return;
    }

    const validFiles = files.filter((f) =>
      ["image/jpeg", "image/png", "image/webp", "image/gif"].includes(f.type)
    );
    if (validFiles.length !== files.length) {
      toast.error("Only JPEG, PNG, WebP, and GIF images are allowed.");
    }
    if (validFiles.length === 0) {
      e.target.value = "";
      return;
    }

    const oversized = validFiles.filter((f) => f.size > 5 * 1024 * 1024);
    if (oversized.length > 0) {
      toast.error("Each image must be smaller than 5MB.");
      e.target.value = "";
      return;
    }

    const newUrls = validFiles.map((f) => URL.createObjectURL(f));
    setSelectedFiles((prev) => [...prev, ...validFiles]);
    setPreviewUrls((prev) => [...prev, ...newUrls]);
    e.target.value = "";
  };

  const removeImage = (idx: number) => {
    URL.revokeObjectURL(previewUrls[idx]);
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviewUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const uploadImages = async (): Promise<{ url: string; alt: string }[]> => {
    if (selectedFiles.length === 0) return [];
    setUploading(true);
    try {
      const formData = new FormData();
      selectedFiles.forEach((f) => formData.append("images", f));
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Image upload failed");
      }
      return data.images || [];
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    // Guests can post too — no auth gate.
    const trimmed = content.trim();
    if (!trimmed && selectedFiles.length === 0) {
      toast.error("Write something or add an image to post.");
      return;
    }
    if (trimmed.length > MAX_CONTENT) {
      toast.error(`Post is too long (max ${MAX_CONTENT} characters).`);
      return;
    }
    if (!ready) {
      toast.info("একটু অপেক্ষা করুন, প্রস্তুত হচ্ছে…");
      return;
    }

    setSubmitting(true);
    try {
      let uploadedImages: { url: string; alt: string }[] = [];
      if (selectedFiles.length > 0) {
        uploadedImages = await uploadImages();
      }

      const buildBody = (token: string | null) =>
        JSON.stringify({
          content: trimmed,
          images: uploadedImages.length > 0 ? uploadedImages : undefined,
          ...(!isAuthenticated && token ? { guestToken: token } : {}),
        });

      let res = await fetch("/api/community/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: buildBody(guestToken),
      });

      // On 401 for guests, re-mint the guest identity and retry once.
      if (res.status === 401 && !isAuthenticated) {
        const newToken = await onReMintGuest();
        if (newToken) {
          res = await fetch("/api/community/posts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: buildBody(newToken),
          });
        }
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to create post");
      }

      // Reset composer
      setContent("");
      previewUrls.forEach((u) => URL.revokeObjectURL(u));
      setSelectedFiles([]);
      setPreviewUrls([]);

      // If post was held for moderation, show a toast — API may not return the
      // post in the feed yet, so still prepend but with the moderation flag.
      if (data.message) {
        toast.info(data.message);
      } else {
        toast.success("Posted to community");
      }

      // Only prepend if the post was published (status check via message presence
      // is not reliable; the API returns the post object either way).
      if (data.id) {
        const newPost: Post = {
          id: data.id,
          content: data.content,
          createdAt: data.createdAt,
          status: data.status,
          isBotPost: data.isBotPost ?? false,
          likeCount: data.likeCount ?? 0,
          commentCount: data.commentCount ?? 0,
          hasLiked: data.hasLiked ?? false,
          author: data.author,
          images: data.images || [],
        };
        onPostCreated(newPost);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to create post";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl/Cmd + Enter to submit
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      handleSubmit();
    }
  };

  const remaining = MAX_CONTENT - content.length;
  const displayName = isAuthenticated
    ? session?.user?.name || "You"
    : guestName || "Guest";

  return (
    <Card className="border-border/80 shadow-sm">
      <CardContent className="p-4 sm:p-5 space-y-3">
        {/* Guest banner */}
        {!isAuthenticated && (
          <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-amber-700 dark:text-amber-300">
            <Info className="h-4 w-4 mt-0.5 shrink-0" />
            <div className="text-xs leading-relaxed flex-1">
              আপনি গেস্ট হিসেবে পোস্ট করছেন — পরে সাইন আপ করলে আপনার পোস্ট আপনার
              অ্যাকাউন্টে থাকবে।{" "}
              <button
                type="button"
                onClick={() => navigateTo("login")}
                className="font-semibold underline underline-offset-2 hover:text-amber-800 dark:hover:text-amber-200"
              >
                সাইন আপ করুন
              </button>
            </div>
          </div>
        )}

        {/* One-time guest name prompt */}
        {guestNeedsName && (
          <GuestNamePrompt
            disabled={submitting || uploading}
            onSubmit={async (name) => {
              const t = await onSetNameAndMint(name);
              if (t) {
                toast.success("নাম সংরক্ষিত হয়েছে। এখন পোস্ট করুন!");
              } else {
                toast.error("নাম সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
              }
            }}
          />
        )}

        <div className="flex gap-3">
          <Avatar className="h-10 w-10 sm:h-11 sm:w-11 shrink-0">
            {isAuthenticated && session?.user?.image ? (
              <AvatarImage src={session.user.image} alt={session.user.name || "You"} />
            ) : null}
            <AvatarFallback className={getAvatarColor(displayName)}>
              {generateAvatar(displayName)}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0 space-y-3">
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isAuthenticated
                  ? "Share your experience, ask a question, or post an update…"
                  : "আপনার অভিজ্ঞতা শেয়ার করুন, প্রশ্ন করুন, বা আপডেট পোস্ট করুন…"
              }
              className="min-h-[88px] resize-none border-0 bg-muted/40 focus-visible:bg-background focus-visible:ring-1 px-3"
              maxLength={MAX_CONTENT}
              aria-label="Post content"
            />

            {/* Image previews */}
            {previewUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {previewUrls.map((url, idx) => (
                  <div
                    key={idx}
                    className="relative group aspect-square rounded-lg overflow-hidden border border-border bg-muted"
                  >
                    { }
                    <img
                      src={url}
                      alt={`Preview ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-1 right-1 h-7 w-7 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors"
                      aria-label={`Remove image ${idx + 1}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  className="hidden"
                  onChange={handleFileSelect}
                  aria-label="Upload images"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={selectedFiles.length >= MAX_IMAGES || submitting}
                  className="text-muted-foreground hover:text-primary h-9"
                >
                  <ImagePlus className="h-4 w-4 mr-1.5" />
                  <span className="hidden sm:inline">Photo</span>
                  {selectedFiles.length > 0 && (
                    <Badge
                      variant="secondary"
                      className="ml-1 bg-primary/10 text-primary text-[10px] px-1.5 py-0"
                    >
                      {selectedFiles.length}/{MAX_IMAGES}
                    </Badge>
                  )}
                </Button>
              </div>

              <div className="flex items-center gap-3">
                {content.length > 0 && (
                  <span
                    className={`text-xs tabular-nums ${
                      remaining < 100
                        ? remaining < 0
                          ? "text-destructive"
                          : "text-amber-600 dark:text-amber-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {remaining}
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSubmit}
                  disabled={
                    submitting ||
                    uploading ||
                    !ready ||
                    guestNeedsName ||
                    (!content.trim() && selectedFiles.length === 0)
                  }
                  className="h-9 px-4"
                >
                  {submitting || uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {uploading ? "Uploading…" : "Posting…"}
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" />
                      Post
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------------- Guest Name Prompt (inline) ----------------

interface GuestNamePromptProps {
  disabled?: boolean;
  onSubmit: (name: string) => Promise<void>;
}

function GuestNamePrompt({ disabled, onSubmit }: GuestNamePromptProps) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setSaving(true);
    try {
      await onSubmit(trimmed);
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="আপনার নাম লিখুন"
        maxLength={MAX_GUEST_NAME}
        disabled={disabled || saving}
        className="h-8 bg-background text-sm"
        aria-label="আপনার নাম লিখুন"
      />
      <Button
        type="button"
        size="sm"
        onClick={handleSave}
        disabled={disabled || saving || !name.trim()}
        className="h-8 shrink-0 bg-amber-500 hover:bg-amber-600 text-white"
      >
        {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "সংরক্ষণ"}
      </Button>
    </div>
  );
}

// ---------------- Post Card ----------------

interface PostCardProps {
  post: Post;
  isAuthenticated: boolean;
  onLikeUpdate: (postId: string, liked: boolean, likeCount: number) => void;
  onCommentCountUpdate: (postId: string, delta: number) => void;
  guestToken: string | null;
  onReMintGuest: () => Promise<string | null>;
}

function PostCard({
  post,
  isAuthenticated,
  onLikeUpdate,
  onCommentCountUpdate,
  guestToken,
  onReMintGuest,
}: PostCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [likePending, setLikePending] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const handleLike = async () => {
    // No auth gate — guests can like too.
    if (likePending) return;

    // Optimistic update
    const newLiked = !post.hasLiked;
    const newCount = newLiked
      ? post.likeCount + 1
      : Math.max(0, post.likeCount - 1);
    onLikeUpdate(post.id, newLiked, newCount);
    setLikePending(true);

    try {
      const sendLike = (token: string | null) =>
        fetch(`/api/community/posts/${post.id}/like`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(withGuestToken({}, isAuthenticated, token)),
        });

      let res = await sendLike(guestToken);
      // On 401 for guests, re-mint the guest identity and retry once.
      if (res.status === 401 && !isAuthenticated) {
        const newToken = await onReMintGuest();
        if (newToken) res = await sendLike(newToken);
      }
      if (!res.ok) throw new Error("Failed to toggle like");
      const data = await res.json();
      onLikeUpdate(post.id, data.liked, data.likeCount);
    } catch (err) {
      // Revert on error
      onLikeUpdate(post.id, post.hasLiked, post.likeCount);
      toast.error("Could not update like. Please try again.");
    } finally {
      setLikePending(false);
    }
  };

  const toggleComments = () => {
    setCommentsOpen((prev) => !prev);
  };

  return (
    <Card data-post-id={post.id} className="overflow-hidden border-border/80 shadow-sm hover:shadow-md transition-shadow scroll-mt-32">
      <CardContent className="p-4 sm:p-5">
        {/* Header */}
        <div className="flex items-start gap-3">
          <Avatar className="h-10 w-10 sm:h-11 sm:w-11 shrink-0">
            {post.author.image ? (
              <AvatarImage src={post.author.image} alt={post.author.name} />
            ) : null}
            <AvatarFallback className={getAvatarColor(post.author.name)}>
              {generateAvatar(post.author.name)}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-sm sm:text-base truncate">
                {post.author.name}
              </span>
              {post.author.isBot || post.isBotPost ? (
                <Badge
                  variant="secondary"
                  className="bg-primary/10 text-primary gap-1 px-1.5 py-0 text-[10px]"
                  title="Community member"
                >
                  <BadgeCheck className="h-3 w-3" />
                  Member
                </Badge>
              ) : null}
              {post.author.role === "ADMIN" && (
                <Badge
                  variant="secondary"
                  className="bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1.5 py-0 text-[10px]"
                >
                  Admin
                </Badge>
              )}
              {post.author.role === "GUEST" && (
                <Badge
                  variant="secondary"
                  className="bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 px-1.5 py-0 text-[10px]"
                >
                  গেস্ট
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
              {post.author.district && (
                <>
                  <MapPin className="h-3 w-3" />
                  <span className="truncate">{post.author.district}</span>
                  <span aria-hidden>·</span>
                </>
              )}
              <span>{timeAgo(post.createdAt)}</span>
            </div>
          </div>

          {/* Report / actions dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0 text-muted-foreground hover:text-foreground"
                aria-label="Post options"
              >
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem
                onClick={() => setReportOpen(true)}
                className="text-amber-600 dark:text-amber-400 focus:text-amber-600 focus:dark:text-amber-400"
              >
                <Flag className="h-4 w-4 mr-2" />
                Report post
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Content */}
        {post.content && (
          <p className="text-sm sm:text-[15px] leading-relaxed mt-3 whitespace-pre-wrap break-words">
            {post.content}
          </p>
        )}

        {/* Images */}
        {post.images && post.images.length > 0 && (
          <PostImages images={post.images} />
        )}

        {/* Actions */}
        <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-border/70">
          <div className="flex items-center gap-1 sm:gap-2">
            <LikeButton
              liked={post.hasLiked}
              count={post.likeCount}
              pending={likePending}
              onClick={handleLike}
            />
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleComments}
              className={`h-9 px-2.5 ${
                commentsOpen
                  ? "text-primary bg-primary/5"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label="Comments"
              aria-expanded={commentsOpen}
            >
              <MessageCircle className="h-4 w-4" />
              <span className="text-xs font-medium tabular-nums">
                {post.commentCount}
              </span>
            </Button>
          </div>

          <span className="text-[11px] text-muted-foreground hidden sm:inline">
            Be kind and respectful
          </span>
        </div>

        {/* Comments */}
        {commentsOpen && (
          <CommentsSection
            postId={post.id}
            isAuthenticated={isAuthenticated}
            onCommentAdded={() => onCommentCountUpdate(post.id, 1)}
            guestToken={guestToken}
            onReMintGuest={onReMintGuest}
          />
        )}
      </CardContent>

      <ReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        postId={post.id}
        isAuthenticated={isAuthenticated}
      />
    </Card>
  );
}

// ---------------- Like Button ----------------

interface LikeButtonProps {
  liked: boolean;
  count: number;
  pending: boolean;
  onClick: () => void;
}

function LikeButton({ liked, count, pending, onClick }: LikeButtonProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      disabled={pending}
      className={`h-9 px-2.5 group ${
        liked
          ? "text-rose-500 hover:text-rose-600"
          : "text-muted-foreground hover:text-rose-500"
      }`}
      aria-label={liked ? "Unlike post" : "Like post"}
      aria-pressed={liked}
    >
      {pending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Heart
          className={`h-4 w-4 transition-transform group-active:scale-90 ${
            liked ? "fill-current" : ""
          }`}
        />
      )}
      <span className="text-xs font-medium tabular-nums">{count}</span>
    </Button>
  );
}

// ---------------- Post Images ----------------

interface PostImagesProps {
  images: PostImage[];
}

function PostImages({ images }: PostImagesProps) {
  const sorted = useMemo(
    () => [...images].sort((a, b) => a.position - b.position),
    [images]
  );

  if (sorted.length === 0) return null;

  // Single image — compact square thumbnail (NOT full-width)
  if (sorted.length === 1) {
    const img = sorted[0];
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        <div className="group relative w-44 h-44 sm:w-52 sm:h-52 rounded-lg sm:rounded-xl overflow-hidden bg-muted ring-1 ring-border/60 shadow-sm cursor-pointer transition-transform duration-200 hover:scale-105">
          <img
            src={img.imageUrl}
            alt={img.altText || "Community post image"}
            className="w-full h-full object-cover"
            loading="lazy"
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-200 group-hover:bg-black/40 group-hover:opacity-100">
            <Maximize2 className="h-5 w-5 text-white drop-shadow" />
          </div>
        </div>
      </div>
    );
  }

  // Multiple images — small square thumbnails in a wrap
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {sorted.map((img) => (
        <div
          key={img.id}
          className="group relative w-28 h-28 sm:w-32 sm:h-32 rounded-lg sm:rounded-xl overflow-hidden bg-muted ring-1 ring-border/60 shadow-sm cursor-pointer transition-transform duration-200 hover:scale-105"
        >
          <img
            src={img.imageUrl}
            alt={img.altText || "Community post image"}
            className="w-full h-full object-cover"
            loading="lazy"
          />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-200 group-hover:bg-black/40 group-hover:opacity-100">
            <Maximize2 className="h-5 w-5 text-white drop-shadow" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------- Comments Section ----------------

interface CommentsSectionProps {
  postId: string;
  isAuthenticated: boolean;
  onCommentAdded: () => void;
  guestToken: string | null;
  onReMintGuest: () => Promise<string | null>;
}

function CommentsSection({
  postId,
  isAuthenticated,
  onCommentAdded,
  guestToken,
  onReMintGuest,
}: CommentsSectionProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const url = withGuestTokenQuery(
          `/api/community/posts/${postId}/comments`,
          isAuthenticated,
          guestToken
        );
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) throw new Error("Failed to load comments");
        const data = (await res.json()) as Comment[];
        if (!cancelled) setComments(data);
      } catch (err) {
        console.error("[CommentsSection] load", err);
        if (!cancelled) setError("Could not load comments.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
     
  }, [postId, retryNonce, isAuthenticated, guestToken]);

  const handleRetry = () => {
    loadedRef.current = false;
    setRetryNonce((n) => n + 1);
  };

  const handleAddComment = async (parentId?: string, text?: string) => {
    const contentText = (text ?? newComment).trim();
    // No auth gate — guests can comment too.
    if (!contentText) return;
    if (contentText.length > MAX_COMMENT) {
      toast.error(`Comment is too long (max ${MAX_COMMENT} characters).`);
      return;
    }

    setSubmitting(true);
    try {
      const sendComment = (token: string | null) =>
        fetch(`/api/community/posts/${postId}/comments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            withGuestToken(
              { content: contentText, parentId: parentId || undefined },
              isAuthenticated,
              token
            )
          ),
        });

      let res = await sendComment(guestToken);
      // On 401 for guests, re-mint the guest identity and retry once.
      if (res.status === 401 && !isAuthenticated) {
        const newToken = await onReMintGuest();
        if (newToken) res = await sendComment(newToken);
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to add comment");

      if (data.message) {
        toast.info(data.message);
      }

      // Add the new comment to local state
      const newEntry: Comment = {
        id: data.id,
        content: data.content,
        createdAt: data.createdAt,
        isBot: data.isBot ?? data.author?.isBot ?? false,
        likeCount: data.likeCount ?? 0,
        hasLiked: false,
        author: data.author,
        replies: [],
      };

      if (parentId) {
        // Add as reply
        setComments((prev) =>
          prev.map((c) =>
            c.id === parentId
              ? { ...c, replies: [...c.replies, newEntry] }
              : c
          )
        );
      } else {
        setComments((prev) => [...prev, newEntry]);
      }

      if (!parentId) setNewComment("");
      onCommentAdded();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to add comment";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCommentLikeUpdate = useCallback(
    (commentId: string, liked: boolean, likeCount: number) => {
      const updateInList = (list: Comment[]): Comment[] =>
        list.map((c) => {
          if (c.id === commentId) {
            return { ...c, hasLiked: liked, likeCount };
          }
          if (c.replies.length > 0) {
            return { ...c, replies: updateInList(c.replies) };
          }
          return c;
        });
      setComments((prev) => updateInList(prev));
    },
    []
  );

  return (
    <div className="mt-3 pt-3 border-t border-border/70 space-y-3">
      {loading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div key={i} className="flex gap-2.5">
              <Skeleton className="h-8 w-8 rounded-full shrink-0" />
              <div className="flex-1 space-y-1.5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="text-center py-3">
          <p className="text-xs text-muted-foreground">{error}</p>
          <Button
            variant="ghost"
            size="sm"
            className="mt-1 h-8 text-xs"
            onClick={handleRetry}
          >
            <RefreshCw className="h-3 w-3 mr-1" />
            Retry
          </Button>
        </div>
      ) : comments.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-2">
          No comments yet. Be the first to share your thoughts.
        </p>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto pr-1 -mr-1 community-scroll">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              postId={postId}
              isAuthenticated={isAuthenticated}
              onLikeUpdate={handleCommentLikeUpdate}
              onReply={(text) => handleAddComment(comment.id, text)}
              submitting={submitting}
              guestToken={guestToken}
              onReMintGuest={onReMintGuest}
            />
          ))}
        </div>
      )}

      {/* Comment input */}
      <div className="flex gap-2 items-start pt-1">
        <CommentInput
          value={newComment}
          onChange={setNewComment}
          onSubmit={() => handleAddComment()}
          disabled={submitting}
          placeholder="Write a comment…"
        />
      </div>
    </div>
  );
}

// ---------------- Comment Input ----------------

interface CommentInputProps {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
}

function CommentInput({
  value,
  onChange,
  onSubmit,
  disabled,
  placeholder,
  autoFocus,
}: CommentInputProps) {
  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (value.trim()) onSubmit();
    }
  };

  return (
    <div className="flex items-end gap-2 w-full">
      <Textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder || "Write a comment…"}
        disabled={disabled}
        autoFocus={autoFocus}
        rows={1}
        maxLength={MAX_COMMENT}
        aria-label={placeholder || "Comment input"}
        className="min-h-[40px] max-h-32 resize-none bg-muted/40 border-0 focus-visible:bg-background focus-visible:ring-1 text-sm py-2"
      />
      <Button
        size="icon"
        onClick={onSubmit}
        disabled={disabled || !value.trim()}
        className="h-9 w-9 shrink-0"
        aria-label="Send comment"
      >
        <Send className="h-4 w-4" />
      </Button>
    </div>
  );
}

// ---------------- Comment Item (recursive) ----------------

interface CommentItemProps {
  comment: Comment;
  postId: string;
  isAuthenticated: boolean;
  onLikeUpdate: (commentId: string, liked: boolean, likeCount: number) => void;
  onReply: (text: string) => void;
  submitting: boolean;
  isReply?: boolean;
  guestToken: string | null;
  onReMintGuest: () => Promise<string | null>;
}

function CommentItem({
  comment,
  postId,
  isAuthenticated,
  onLikeUpdate,
  onReply,
  submitting,
  isReply = false,
  guestToken,
  onReMintGuest,
}: CommentItemProps) {
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [likePending, setLikePending] = useState(false);

  const handleLike = async () => {
    // No auth gate — guests can like comments too.
    if (likePending) return;

    const newLiked = !comment.hasLiked;
    const newCount = newLiked
      ? comment.likeCount + 1
      : Math.max(0, comment.likeCount - 1);
    onLikeUpdate(comment.id, newLiked, newCount);
    setLikePending(true);

    try {
      const sendLike = (token: string | null) =>
        fetch(`/api/community/comments/${comment.id}/like`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(withGuestToken({}, isAuthenticated, token)),
        });

      let res = await sendLike(guestToken);
      // On 401 for guests, re-mint the guest identity and retry once.
      if (res.status === 401 && !isAuthenticated) {
        const newToken = await onReMintGuest();
        if (newToken) res = await sendLike(newToken);
      }
      if (!res.ok) throw new Error("Failed to toggle like");
      const data = await res.json();
      onLikeUpdate(comment.id, data.liked, data.likeCount);
    } catch (err) {
      onLikeUpdate(comment.id, comment.hasLiked, comment.likeCount);
      toast.error("Could not update like.");
    } finally {
      setLikePending(false);
    }
  };

  const handleReply = () => {
    const text = replyText.trim();
    if (!text) return;
    onReply(text);
    setReplyText("");
    setShowReplyInput(false);
  };

  return (
    <div className={`flex gap-2.5 ${isReply ? "ml-9 sm:ml-11" : ""}`}>
      <Avatar className="h-8 w-8 sm:h-9 sm:w-9 shrink-0">
        {comment.author.image ? (
          <AvatarImage src={comment.author.image} alt={comment.author.name} />
        ) : null}
        <AvatarFallback
          className={`text-xs ${getAvatarColor(comment.author.name)}`}
        >
          {generateAvatar(comment.author.name)}
        </AvatarFallback>
      </Avatar>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-sm font-medium truncate">
            {comment.author.name}
          </span>
          {comment.author.isBot || comment.isBot ? (
            <Badge
              variant="secondary"
              className="bg-primary/10 text-primary gap-0.5 px-1 py-0 text-[9px]"
            >
              <BadgeCheck className="h-2.5 w-2.5" />
              Member
            </Badge>
          ) : null}
          {comment.author.role === "ADMIN" && (
            <Badge
              variant="secondary"
              className="bg-amber-500/10 text-amber-600 dark:text-amber-400 px-1 py-0 text-[9px]"
            >
              Admin
            </Badge>
          )}
          {comment.author.role === "GUEST" && (
            <Badge
              variant="secondary"
              className="bg-zinc-500/10 text-zinc-600 dark:text-zinc-300 px-1 py-0 text-[9px]"
            >
              গেস্ট
            </Badge>
          )}
          <span className="text-[11px] text-muted-foreground">
            {timeAgo(comment.createdAt)}
          </span>
        </div>

        <p className="text-sm leading-relaxed mt-0.5 whitespace-pre-wrap break-words">
          {comment.content}
        </p>

        <div className="flex items-center gap-3 mt-1">
          <button
            type="button"
            onClick={handleLike}
            disabled={likePending}
            className={`inline-flex items-center gap-1 text-[11px] font-medium transition-colors disabled:opacity-50 ${
              comment.hasLiked
                ? "text-rose-500 hover:text-rose-600"
                : "text-muted-foreground hover:text-rose-500"
            }`}
            aria-label={comment.hasLiked ? "Unlike comment" : "Like comment"}
            aria-pressed={comment.hasLiked}
          >
            {likePending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Heart
                className={`h-3 w-3 ${comment.hasLiked ? "fill-current" : ""}`}
              />
            )}
            {comment.likeCount > 0 && (
              <span className="tabular-nums">{comment.likeCount}</span>
            )}
          </button>

          {!isReply && (
            <button
              type="button"
              onClick={() => setShowReplyInput((p) => !p)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <CornerDownRight className="h-3 w-3" />
              Reply
            </button>
          )}
        </div>

        {showReplyInput && (
          <div className="mt-2">
            <CommentInput
              value={replyText}
              onChange={setReplyText}
              onSubmit={handleReply}
              disabled={submitting}
              placeholder={`Reply to ${comment.author.name}…`}
              autoFocus
            />
          </div>
        )}

        {/* Nested replies */}
        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-3 space-y-3">
            {comment.replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                postId={postId}
                isAuthenticated={isAuthenticated}
                onLikeUpdate={onLikeUpdate}
                onReply={() => {
                  /* Replies-of-replies not supported by API; ignore */
                }}
                submitting={submitting}
                isReply
                guestToken={guestToken}
                onReMintGuest={onReMintGuest}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- Report Dialog ----------------

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  postId: string;
  isAuthenticated: boolean;
}

function ReportDialog({
  open,
  onOpenChange,
  postId,
  isAuthenticated,
}: ReportDialogProps) {
  const [reason, setReason] = useState<string>("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    setReason("");
    setDescription("");
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      toast.error("Please sign in to report");
      navigateTo("login");
      onOpenChange(false);
      return;
    }
    if (!reason) {
      toast.error("Please select a reason for reporting.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/community/posts/${postId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason,
          description: description.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to submit report");
      toast.success(data.message || "Report submitted. Thank you.");
      reset();
      onOpenChange(false);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Failed to submit report";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!submitting) {
          onOpenChange(v);
          if (!v) reset();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Flag className="h-5 w-5 text-amber-500" />
            Report this post
          </DialogTitle>
          <DialogDescription>
            Help us keep the community safe. Reports are reviewed by our
            moderation team.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="space-y-2">
            <label className="text-sm font-medium">Reason</label>
            <div className="grid gap-1.5">
              {REPORT_REASONS.map((r) => (
                <label
                  key={r}
                  className={`flex items-center gap-2.5 rounded-md border px-3 py-2 text-sm cursor-pointer transition-colors ${
                    reason === r
                      ? "border-primary bg-primary/5 text-foreground"
                      : "border-border hover:bg-accent"
                  }`}
                >
                  <input
                    type="radio"
                    name="report-reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    className="accent-primary"
                  />
                  <span>{r}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Additional details{" "}
              <span className="text-muted-foreground font-normal">(optional)</span>
            </label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide more context about the issue…"
              rows={3}
              maxLength={500}
              className="resize-none"
            />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="outline"
            onClick={() => {
              reset();
              onOpenChange(false);
            }}
            disabled={submitting}
          >
            Cancel
          </Button>
          <Button
            variant="default"
            onClick={handleSubmit}
            disabled={submitting || !reason}
            className="bg-amber-500 hover:bg-amber-600 text-white"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Submitting…
              </>
            ) : (
              <>
                <Flag className="h-4 w-4" />
                Submit report
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- States ----------------

function FeedSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <Card key={i}>
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 sm:h-11 sm:w-11 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-2.5 w-20" />
              </div>
              <Skeleton className="h-8 w-8 rounded-md" />
            </div>
            <div className="mt-3 space-y-2">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-4/5" />
            </div>
            <Skeleton className="h-48 w-full mt-3 rounded-md" />
            <div className="flex gap-3 mt-3 pt-3 border-t border-border/70">
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-7 w-16" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <Card className="border-dashed">
      <CardContent className="p-8 sm:p-12 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
          <MessageCircle className="h-7 w-7" />
        </div>
        <h3 className="font-semibold text-base sm:text-lg mb-1">
          No posts yet
        </h3>
        <p className="text-sm text-muted-foreground max-w-sm mx-auto">
          Be the first to share your experience with the community. Your story
          could inspire another worker today.
        </p>
      </CardContent>
    </Card>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <Card className="border-destructive/30 bg-destructive/5">
      <CardContent className="p-8 sm:p-10 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <X className="h-7 w-7" />
        </div>
        <h3 className="font-semibold text-base sm:text-lg mb-1">
          Something went wrong
        </h3>
        <p className="text-sm text-muted-foreground mb-4">{message}</p>
        <Button onClick={onRetry} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-1.5" />
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}
