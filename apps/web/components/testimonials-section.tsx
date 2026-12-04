"use client";

import * as React from "react";
import { Play, Quote, Star } from "lucide-react";
import { Badge } from "@aquacare/ui/components/ui/badge";

function YouTubeIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        fill="#FF0000"
        d="M23.498 6.186a2.998 2.998 0 0 0-2.112-2.12C19.522 3.5 12 3.5 12 3.5s-7.522 0-9.386.566A2.998 2.998 0 0 0 .502 6.186C0 8.062 0 12 0 12s0 3.938.502 5.814a2.998 2.998 0 0 0 2.112 2.12C4.478 20.5 12 20.5 12 20.5s7.522 0 9.386-.566a2.998 2.998 0 0 0 2.112-2.12C24 15.938 24 12 24 12s0-3.938-.502-5.814Z"
      />
      <path fill="#FFFFFF" d="M9.75 15.568V8.432L15.818 12 9.75 15.568Z" />
    </svg>
  );
}

function InstagramIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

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
  return (
    /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) ||
    (url.includes("/reels/") && !url.includes("instagram.com"))
  );
}

function getOfficialEmbedSrc(platform: TestimonialItem["platform"], url: string | null): string | null {
  if (!url) return null;
  if (platform === "YOUTUBE") {
    const shortsMatch = url.match(/shorts\/([a-zA-Z0-9_-]+)/);
    const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/);
    const youtuMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
    const id = shortsMatch?.[1] || watchMatch?.[1] || youtuMatch?.[1];
    if (id) {
      return `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&enablejsapi=1`;
    }
  }
  if (platform === "INSTAGRAM") {
    const match = url.match(/instagram\.com\/(?:[^/?#]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (match) {
      const kind = match[1]!.toLowerCase() === "reels" ? "reel" : match[1]!.toLowerCase();
      return `https://www.instagram.com/${kind}/${match[2]!}/embed/`;
    }
  }
  return null;
}

export function TestimonialsSection({ items }: { items: TestimonialItem[] }) {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const videoRefs = React.useRef<Record<string, HTMLVideoElement | null>>({});
  const iframeRefs = React.useRef<Record<string, HTMLIFrameElement | null>>({});
  const [sectionVisited, setSectionVisited] = React.useState(false);
  const [pausedIds, setPausedIds] = React.useState<Record<string, boolean>>({});

  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el || sectionVisited) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSectionVisited(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.05 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [sectionVisited]);

  function toggleReelPlayback(item: TestimonialItem, isDirectVideo: boolean) {
    if (!sectionVisited) return;
    const nextPaused = !pausedIds[item.id];
    setPausedIds((prev) => ({ ...prev, [item.id]: nextPaused }));

    if (isDirectVideo) {
      const video = videoRefs.current[item.id];
      if (!video) return;
      if (nextPaused) {
        video.pause();
      } else {
        void video.play().catch(() => {});
      }
      return;
    }

    if (item.platform === "YOUTUBE") {
      const iframe = iframeRefs.current[item.id];
      iframe?.contentWindow?.postMessage(
        JSON.stringify({
          event: "command",
          func: nextPaused ? "pauseVideo" : "playVideo",
          args: [],
        }),
        "https://www.youtube.com"
      );
    }
  }

  const reels = items.filter((i) => i.platform !== "TEXT");
  const textReviews = items.filter((i) => i.platform === "TEXT");

  return (
    <section ref={sectionRef} className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-primary">
          Real Homes. Real Purity.
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
          Customer Video Reels &amp; Verified Reviews
        </h2>
      </div>

      {/* Video Reels Row (every reel loads inside its 9:16 card when visiting this section) */}
      {reels.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 w-full">
          {reels.map((r) => {
            const isDirectVideo = r.platform === "VIDEO" || isDirectVideoUrl(r.embedUrl);
            const isYouTube =
              r.platform === "YOUTUBE" ||
              Boolean(r.embedUrl && /(youtube\.com|youtu\.be)/i.test(r.embedUrl));
            const embedSrc = !isDirectVideo ? getOfficialEmbedSrc(r.platform, r.embedUrl) : null;
            const isPaused = Boolean(pausedIds[r.id]);
            const supportsClickToggle =
              sectionVisited && ((isDirectVideo && Boolean(r.embedUrl)) || (r.platform === "YOUTUBE" && Boolean(embedSrc)));

            return (
              <div
                key={r.id}
                className="relative aspect-[9/16] w-full rounded-2xl overflow-hidden border border-primary/30 bg-black shadow-lg"
              >
                {isYouTube && r.embedUrl && (
                  <a
                    href={r.embedUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Watch ${r.authorName} on YouTube`}
                    title="Watch on YouTube"
                    className="absolute top-2.5 right-2.5 z-20 inline-flex size-8 items-center justify-center rounded-full bg-white/95 shadow-md transition-transform hover:scale-110"
                  >
                    <YouTubeIcon className="size-4.5" />
                  </a>
                )}
                {sectionVisited ? (
                  <>
                    {r.platform === "INSTAGRAM" && embedSrc ? (
                      <>
                        <iframe
                          src={embedSrc}
                          title={r.authorName}
                          scrolling="no"
                          className="absolute inset-x-0 w-full border-0 bg-black"
                          style={{
                            top: "-87px",
                            height: "calc(100% + 120px)",
                            transform: "scale(1.62)",
                            transformOrigin: "top center",
                          }}
                          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                          allowFullScreen
                        />
                        {r.embedUrl && (
                          <a
                            href={r.embedUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${r.authorName} reel on Instagram`}
                            title="Open on Instagram"
                            className="absolute top-2.5 right-2.5 z-20 inline-flex size-8 items-center justify-center rounded-full bg-white/95 text-[#E1306C] shadow-md transition-transform hover:scale-110"
                          >
                            <InstagramIcon className="size-4" />
                          </a>
                        )}
                      </>
                    ) : r.platform === "INSTAGRAM" && r.embedUrl ? (
                      <a
                        href={r.embedUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Watch ${r.authorName} reel on Instagram`}
                        className="group relative block h-full w-full"
                      >
                        {r.thumbnailUrl ? (
                          <img
                            src={r.thumbnailUrl}
                            alt={r.authorName}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="h-full w-full bg-gradient-to-br from-[#01127E] via-[#4c1d95] to-[#E1306C]" />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/15" />
                        <span className="absolute top-3 right-3 inline-flex size-9 items-center justify-center rounded-full bg-white/95 text-[#E1306C] shadow-md transition-transform group-hover:scale-110">
                          <InstagramIcon className="size-4.5" />
                        </span>
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-4 text-center">
                          <span className="flex size-14 items-center justify-center rounded-full bg-white/95 text-[#E1306C] shadow-xl transition-transform group-hover:scale-105">
                            <Play className="size-6 fill-[#E1306C] ml-0.5" />
                          </span>
                          <span className="rounded-full bg-black/55 backdrop-blur-xs px-3 py-1 text-[11px] font-semibold text-white">
                            Watch on Instagram
                          </span>
                        </div>
                        <div className="absolute bottom-3 left-3 right-3 text-white space-y-1">
                          <p className="font-bold text-sm truncate">{r.authorName}</p>
                          {r.authorRole && <p className="text-[11px] text-sky-200 truncate">{r.authorRole}</p>}
                          {r.quote && <p className="text-xs text-white/90 line-clamp-2">{r.quote}</p>}
                        </div>
                      </a>
                    ) : isDirectVideo && r.embedUrl ? (
                      <video
                        ref={(node) => {
                          videoRefs.current[r.id] = node;
                          if (node && !isPaused && node.paused) {
                            node.muted = true;
                            node.defaultMuted = true;
                            void node.play().catch(() => {});
                          }
                        }}
                        src={r.embedUrl}
                        poster={r.thumbnailUrl || undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="auto"
                        disablePictureInPicture
                        controlsList="nodownload nofullscreen noremoteplayback"
                        className="h-full w-full object-cover bg-black pointer-events-none select-none"
                      />
                    ) : embedSrc ? (
                      <iframe
                        ref={(node) => {
                          iframeRefs.current[r.id] = node;
                        }}
                        src={embedSrc}
                        title={r.authorName}
                        tabIndex={-1}
                        onLoad={(e) => {
                          e.currentTarget.contentWindow?.postMessage(
                            JSON.stringify({ event: "listening" }),
                            "https://www.youtube.com"
                          );
                        }}
                        className="absolute -inset-[2px] h-[calc(100%+4px)] w-[calc(100%+4px)] border-0 pointer-events-none"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      />
                    ) : null}

                    {supportsClickToggle && (
                      <button
                        type="button"
                        onClick={() => toggleReelPlayback(r, isDirectVideo)}
                        aria-label={isPaused ? `Play ${r.authorName}` : `Pause ${r.authorName}`}
                        className="absolute inset-0 z-10 flex items-center justify-center bg-transparent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {isPaused && (
                          <span className="flex size-14 items-center justify-center rounded-full bg-white/95 text-primary shadow-xl transition-transform hover:scale-105">
                            <Play className="size-6 fill-primary ml-0.5" />
                          </span>
                        )}
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {r.thumbnailUrl ? (
                      <img
                        src={r.thumbnailUrl}
                        alt={r.authorName}
                        loading="lazy"
                        className="h-full w-full object-cover opacity-85"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-[#01127E] via-[#0A12A1] to-[#0EA5E9]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute top-3 left-3">
                      <Badge variant={r.platform === "YOUTUBE" ? "destructive" : "aqua"} className="gap-1.5">
                        {r.platform === "YOUTUBE" ? (
                          <>
                            <span className="inline-flex size-4 items-center justify-center rounded-full bg-white">
                              <YouTubeIcon className="size-2.5" />
                            </span>
                            <span>YouTube Shorts</span>
                          </>
                        ) : isDirectVideo ? (
                          "Customer Reel"
                        ) : (
                          "Instagram Reel"
                        )}
                      </Badge>
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 text-white space-y-1">
                      <p className="font-bold text-sm truncate">{r.authorName}</p>
                      {r.authorRole && <p className="text-[11px] text-sky-200 truncate">{r.authorRole}</p>}
                      {r.quote && <p className="text-xs text-white/90 line-clamp-2">{r.quote}</p>}
                    </div>
                  </>
                )}
              </div>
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
