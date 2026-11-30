"use client";

import * as React from "react";
import { Play, Quote, Star, X } from "lucide-react";
import { Badge } from "@aquacare/ui/components/ui/badge";

export type TestimonialItem = {
  id: string;
  platform: "INSTAGRAM" | "YOUTUBE" | "VIDEO" | "TEXT";
  embedUrl: string | null;
  authorName: string;
  authorRole: string | null;
  rating: number;
  quote: string | null;
  thumbnailUrl: string | null;
};

function isDirectVideoUrl(url: string | null): boolean {
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) || url.includes("/reels/");
}

function getOfficialEmbedSrc(platform: TestimonialItem["platform"], url: string | null): string | null {
  if (!url) return null;
  if (platform === "YOUTUBE") {
    const shortsMatch = url.match(/shorts\/([a-zA-Z0-9_-]+)/);
    const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/);
    const youtuMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
    const id = shortsMatch?.[1] || watchMatch?.[1] || youtuMatch?.[1];
    if (id) return `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0`;
  }
  if (platform === "INSTAGRAM") {
    const clean = url.split("?")[0]!.replace(/\/+$/, "");
    return `${clean}/embed/`;
  }
  return null;
}

export function TestimonialsSection({ items }: { items: TestimonialItem[] }) {
  const [playingInlineId, setPlayingInlineId] = React.useState<string | null>(null);

  const reels = items.filter((i) => i.platform !== "TEXT");
  const textReviews = items.filter((i) => i.platform === "TEXT");

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Real Homes. Real Purity.
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Customer Video Reels & Verified Reviews
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">
          Click any vertical reel to watch installation stories & water TDS tests
        </p>
      </div>

      {/* Video Reels Row (every reel plays directly inside its 9:16 card with no popup dialog) */}
      {reels.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {reels.map((r) => {
            const isDirectVideo = r.platform === "VIDEO" || isDirectVideoUrl(r.embedUrl);
            const embedSrc = !isDirectVideo ? getOfficialEmbedSrc(r.platform, r.embedUrl) : null;
            const isPlayingInline = playingInlineId === r.id;

            if (isPlayingInline) {
              return (
                <div
                  key={r.id}
                  className="relative aspect-[9/16] rounded-2xl overflow-hidden border border-primary/40 bg-black shadow-lg flex flex-col"
                >
                  {r.platform === "INSTAGRAM" ? (
                    <>
                      <div className="flex items-center justify-between bg-zinc-950 px-2.5 py-1.5 text-[11px] text-white shrink-0">
                        <span className="font-medium truncate">{r.authorName}</span>
                        <button
                          type="button"
                          onClick={() => setPlayingInlineId(null)}
                          aria-label="Close reel"
                          className="flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[11px] hover:bg-white/25"
                        >
                          <X className="size-3.5" />
                          Close
                        </button>
                      </div>
                      {embedSrc ? (
                        <iframe
                          src={embedSrc}
                          title={r.authorName}
                          className="flex-1 w-full border-0 bg-white"
                          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      ) : null}
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setPlayingInlineId(null)}
                        aria-label="Stop video"
                        className="absolute right-2 top-2 z-20 rounded-full bg-black/70 p-1.5 text-white hover:bg-black"
                      >
                        <X className="size-4" />
                      </button>
                      {isDirectVideo && r.embedUrl ? (
                        <video
                          src={r.embedUrl}
                          poster={r.thumbnailUrl || undefined}
                          controls
                          autoPlay
                          playsInline
                          className="h-full w-full object-cover bg-black"
                        />
                      ) : embedSrc ? (
                        <iframe
                          src={embedSrc}
                          title={r.authorName}
                          className="h-full w-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      ) : null}
                    </>
                  )}
                </div>
              );
            }

            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setPlayingInlineId(r.id)}
                className="group relative aspect-[9/16] rounded-2xl overflow-hidden border border-border bg-primary-deep text-left shadow-md hover:-translate-y-1 transition-transform"
              >
                {r.thumbnailUrl ? (
                  <img
                    src={r.thumbnailUrl}
                    alt={r.authorName}
                    loading="lazy"
                    className="h-full w-full object-cover opacity-85 group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-[#01127E] via-[#0A12A1] to-[#0EA5E9]" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute top-3 left-3">
                  <Badge variant={r.platform === "YOUTUBE" ? "destructive" : "aqua"}>
                    {r.platform === "YOUTUBE"
                      ? "YouTube Shorts"
                      : isDirectVideo
                        ? "Customer Reel"
                        : "Instagram Reel"}
                  </Badge>
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="flex size-14 items-center justify-center rounded-full bg-white/95 text-primary shadow-xl group-hover:scale-110 transition-transform">
                    <Play className="size-6 fill-primary ml-0.5" />
                  </span>
                </div>
                <div className="absolute bottom-3 left-3 right-3 text-white space-y-1">
                  <p className="font-bold text-sm truncate">{r.authorName}</p>
                  {r.authorRole && <p className="text-[11px] text-sky-200 truncate">{r.authorRole}</p>}
                  {r.quote && <p className="text-xs text-white/90 line-clamp-2">{r.quote}</p>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Written Text Testimonials */}
      {textReviews.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {textReviews.map((t) => (
            <div key={t.id} className="aqua-card p-5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex gap-0.5">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star key={idx} className="size-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <Quote className="size-5 text-primary/25" />
                </div>
                <p className="text-sm text-foreground/90 leading-relaxed">“{t.quote}”</p>
              </div>
              <div className="pt-2 border-t border-border/70">
                <p className="text-sm font-bold text-foreground">{t.authorName}</p>
                {t.authorRole && <p className="text-xs text-muted-foreground">{t.authorRole}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
