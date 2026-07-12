"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import {
  ArrowLeft,
  Play,
  Eye,
  Calendar,
  Youtube,
  Sparkles,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { navigateTo } from "@/lib/store";
import {
  getYouTubeEmbedUrl,
  formatNumber,
  formatDate,
} from "@/lib/format";

interface Video {
  id: string;
  url: string;
  videoId: string;
  title: string;
  description: string | null;
  thumbnail: string;
  category: string | null;
  views: number;
  createdAt: string;
}

interface VideosResponse {
  videos: Video[];
  total: number;
}

export function VideoProofView() {
  const { data: session, status } = useSession();
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);

  // Auth gating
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
        const res = await fetch("/api/videos?limit=50");
        if (!res.ok) return;
        const data: VideosResponse = await res.json();
        if (!active) return;
        setVideos(data.videos || []);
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

  if (status === "loading" || !session) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Skeleton className="h-8 w-8 rounded-full" />
      </div>
    );
  }

  const totalViews = videos.reduce((sum, v) => sum + (v.views || 0), 0);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* ============ HEADER ============ */}
      <section className="relative overflow-hidden border-b border-border">
        {/* Rose gradient backdrop */}
        <div className="absolute inset-0 bg-gradient-to-br from-rose-600 via-rose-700 to-rose-800" />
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
                Real Worker Stories
              </Badge>
              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white">
                Video Payment Proofs
              </h1>
              <p className="max-w-2xl text-rose-50/90 text-sm md:text-base">
                Hear directly from our workers — real interviews, real payment
                moments, real stories. Every video is genuine and unscripted.
              </p>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4 max-w-2xl">
              <div className="rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm p-4">
                <div className="flex items-center gap-2 text-rose-50/80 text-xs font-medium mb-1">
                  <Youtube className="h-3.5 w-3.5" />
                  Total Videos
                </div>
                <div className="text-xl md:text-2xl font-bold text-white">
                  {loading ? (
                    <Skeleton className="h-7 w-12 bg-white/20" />
                  ) : (
                    <>{videos.length}</>
                  )}
                </div>
              </div>
              <div className="rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm p-4">
                <div className="flex items-center gap-2 text-rose-50/80 text-xs font-medium mb-1">
                  <Eye className="h-3.5 w-3.5" />
                  Total Views
                </div>
                <div className="text-xl md:text-2xl font-bold text-white">
                  {loading ? (
                    <Skeleton className="h-7 w-16 bg-white/20" />
                  ) : (
                    <>{formatNumber(totalViews)}</>
                  )}
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl border border-white/20 bg-white/10 backdrop-blur-sm p-4">
                <div className="flex items-center gap-2 text-rose-50/80 text-xs font-medium mb-1">
                  <Sparkles className="h-3.5 w-3.5" />
                  Verified
                </div>
                <div className="text-xl md:text-2xl font-bold text-white">
                  100%
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ VIDEO GRID ============ */}
      <section className="container mx-auto px-4 py-12 flex-1">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="aspect-video rounded-b-none" />
                <CardContent className="p-4 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : videos.length === 0 ? (
          <div className="text-center py-20">
            <Play className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">
              No videos published yet. Check back soon.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {videos.map((video) => (
              <Card
                key={video.id}
                className="overflow-hidden cursor-pointer transition-all hover:shadow-lg hover:-translate-y-0.5 group"
                onClick={() => setSelectedVideo(video)}
              >
                <div className="relative aspect-video bg-muted overflow-hidden">
                  <img
                    src={video.thumbnail}
                    alt={video.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />
                  {/* Play button overlay */}
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-rose-600/95 shadow-xl">
                      <Play className="h-6 w-6 text-white fill-white" />
                    </div>
                  </div>
                  {video.category && (
                    <Badge
                      className="absolute top-2 left-2 bg-rose-600 text-white border-0"
                      variant="secondary"
                    >
                      {video.category}
                    </Badge>
                  )}
                </div>
                <CardContent className="p-4">
                  <h3 className="font-semibold text-sm line-clamp-2 mb-2 min-h-[2.5rem]">
                    {video.title}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      {formatNumber(video.views)} views
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDate(video.createdAt)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* ============ CTA ============ */}
      <section className="border-t border-border bg-gradient-to-br from-rose-500/5 via-rose-500/5 to-rose-500/5">
        <div className="container mx-auto px-4 py-14 text-center">
          <div className="mx-auto max-w-2xl space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold">
              Be in the next success story
            </h2>
            <p className="text-muted-foreground">
              Join thousands of Bangladeshi workers earning from home. Watch
              their stories, then start writing your own.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Button
                size="lg"
                className="gap-2 bg-rose-600 hover:bg-rose-700"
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

      {/* ============ VIDEO PLAYER MODAL ============ */}
      <Dialog
        open={!!selectedVideo}
        onOpenChange={(open) => !open && setSelectedVideo(null)}
      >
        <DialogContent className="max-w-3xl p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-2">
            <DialogTitle className="text-lg">
              {selectedVideo?.title}
            </DialogTitle>
          </DialogHeader>
          {selectedVideo && (
            <div className="aspect-video w-full bg-black">
              <iframe
                src={getYouTubeEmbedUrl(selectedVideo.videoId)}
                title={selectedVideo.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
          {selectedVideo?.description && (
            <div className="p-4 pt-2">
              <p className="text-sm text-muted-foreground">
                {selectedVideo.description}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
