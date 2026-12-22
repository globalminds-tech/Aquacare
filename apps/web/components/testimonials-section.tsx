"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Play, Quote, Star, Video } from "lucide-react";
import { Badge } from "@aquacare/ui/components/ui/badge";
import {
  classifyTestimonialSection,
  stripTestimonialSectionTag,
} from "@aquacare/ui/lib/testimonials";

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
  const clean = stripTestimonialSectionTag(url);
  if (!clean) return false;
  return (
    /\.(mp4|webm|mov|m4v)(\?|$)/i.test(clean) ||
    ((clean.includes("/reels/") || clean.includes("/review-videos/")) &&
      !clean.includes("instagram.com"))
  );
}

function extractYouTubeId(url: string | null): string | null {
  const clean = stripTestimonialSectionTag(url);
  if (!clean) return null;
  const shortsMatch = clean.match(/shorts\/([a-zA-Z0-9_-]+)/);
  const watchMatch = clean.match(/[?&]v=([a-zA-Z0-9_-]+)/);
  const youtuMatch = clean.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
  return shortsMatch?.[1] || watchMatch?.[1] || youtuMatch?.[1] || null;
}

function getOfficialEmbedSrc(
  platform: TestimonialItem["platform"],
  url: string | null,
  variant: "reel" | "review_video" = "reel"
): string | null {
  const clean = stripTestimonialSectionTag(url);
  if (!clean) return null;
  if (platform === "YOUTUBE") {
    const id = extractYouTubeId(clean);
    if (id) {
      if (variant === "review_video") {
        return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`;
      }
      return `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&enablejsapi=1`;
    }
  }
  if (platform === "INSTAGRAM") {
    const match = clean.match(/instagram\.com\/(?:[^/?#]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i);
    if (match) {
      const kind = match[1]!.toLowerCase() === "reels" ? "reel" : match[1]!.toLowerCase();
      return `https://www.instagram.com/${kind}/${match[2]!}/embed/`;
    }
  }
  return null;
}

function useRevealOnView(): [React.RefCallback<HTMLDivElement>, boolean] {
  const [node, setNode] = React.useState<HTMLDivElement | null>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    if (!node || visible) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -40px 0px", threshold: 0.08 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, visible]);

  return [setNode, visible];
}

export function TestimonialsSection({ items }: { items: TestimonialItem[] }) {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const [reelsRef, reelsVisible] = useRevealOnView();
  const [reviewVideosRef, reviewVideosVisible] = useRevealOnView();
  const [textReviewsRef, textReviewsVisible] = useRevealOnView();
  const videoRefs = React.useRef<Record<string, HTMLVideoElement | null>>({});
  const iframeRefs = React.useRef<Record<string, HTMLIFrameElement | null>>({});
  const [sectionVisited, setSectionVisited] = React.useState(false);
  const [pausedIds, setPausedIds] = React.useState<Record<string, boolean>>({});

  function pauseOtherPlayers(activeId: string) {
    for (const [id, videoEl] of Object.entries(videoRefs.current)) {
      if (id !== activeId && videoEl && !videoEl.paused) {
        videoEl.pause();
      }
    }
    for (const [id, iframeEl] of Object.entries(iframeRefs.current)) {
      if (id !== activeId && iframeEl) {
        iframeEl.contentWindow?.postMessage(
          JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
          "https://www.youtube.com"
        );
      }
    }
  }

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

  const reels = items.filter((i) => classifyTestimonialSection(i) === "reel");
  const reviewVideos = items.filter((i) => classifyTestimonialSection(i) === "review_video");
  const textReviews = items.filter((i) => classifyTestimonialSection(i) === "text");

  return (
    <section ref={sectionRef} className="w-full pt-2 pb-12 space-y-10">
      {/* Reels Section with Light-Blue Background Band */}
      <div
        ref={reelsRef}
        className="w-full bg-gradient-to-b from-[#eaf5ff] via-[#eef7ff] to-[#e2f1ff] border-y border-sky-200/60 py-8 sm:py-11 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full space-y-8">
          <div
            data-visible={reelsVisible}
            className="dk-reveal-top"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Real Homes. Real Purity.
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              YouTube Shorts &amp; Insta Reels
            </h2>
          </div>

          {/* Video Reels Row (every reel loads inside its 9:16 card when visiting this section) */}
          {reels.length > 0 && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 w-full">
          {reels.map((r, rIdx) => {
            const cleanUrl = stripTestimonialSectionTag(r.embedUrl);
            const isDirectVideo = r.platform === "VIDEO" || isDirectVideoUrl(cleanUrl);
            const isYouTube =
              r.platform === "YOUTUBE" ||
              Boolean(cleanUrl && /(youtube\.com|youtu\.be)/i.test(cleanUrl));
            const embedSrc = !isDirectVideo ? getOfficialEmbedSrc(r.platform, cleanUrl, "reel") : null;
            const isPaused = Boolean(pausedIds[r.id]);
            const supportsClickToggle =
              sectionVisited && ((isDirectVideo && Boolean(cleanUrl)) || (r.platform === "YOUTUBE" && Boolean(embedSrc)));

            return (
              <div
                key={r.id}
                data-visible={reelsVisible}
                style={{ "--dk-delay": `${Math.min(rIdx, 7) * 140}ms` } as React.CSSProperties}
                className="dk-reveal-left dk-video-frame relative aspect-[9/16] w-full overflow-hidden bg-black shadow-lg"
              >
                {isYouTube && cleanUrl && (
                  <a
                    href={cleanUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Watch ${r.authorName} reel ${rIdx + 1} on YouTube`}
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
                          className="absolute border-0 bg-black"
                          style={{
                            top: "-54px",
                            left: "50%",
                            width: "144%",
                            height: "calc(100% + 230px)",
                            transform: "translateX(-50%)",
                          }}
                          allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                          allowFullScreen
                        />
                        {cleanUrl && (
                          <a
                            href={cleanUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open ${r.authorName} reel ${rIdx + 1} on Instagram`}
                            title="Open on Instagram"
                            className="absolute top-2.5 right-2.5 z-20 inline-flex size-8 items-center justify-center rounded-full bg-white/95 text-[#E1306C] shadow-md transition-transform hover:scale-110"
                          >
                            <InstagramIcon className="size-4" />
                          </a>
                        )}
                      </>
                    ) : r.platform === "INSTAGRAM" && cleanUrl ? (
                      <a
                        href={cleanUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Watch ${r.authorName} reel ${rIdx + 1} on Instagram`}
                        className="dk-insta-overlay group relative block h-full w-full"
                      >
                        {r.thumbnailUrl ? (
                          <Image
                            src={r.thumbnailUrl}
                            alt={r.authorName}
                            fill
                            sizes="(max-width: 1024px) 50vw, 25vw"
                            unoptimized={r.thumbnailUrl.startsWith("data:") || r.thumbnailUrl.endsWith(".svg")}
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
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
                    ) : isDirectVideo && cleanUrl ? (
                      <video
                        ref={(node) => {
                          videoRefs.current[r.id] = node;
                          if (node && !isPaused && node.paused) {
                            node.muted = true;
                            node.defaultMuted = true;
                            void node.play().catch(() => {});
                          }
                        }}
                        src={cleanUrl}
                        poster={r.thumbnailUrl || undefined}
                        autoPlay
                        muted
                        loop
                        playsInline
                        preload="metadata"
                        disablePictureInPicture
                        controlsList="nodownload nofullscreen noremoteplayback"
                        className="h-full w-full object-cover bg-black pointer-events-none select-none"
                      >
                        <track kind="captions" src="/captions/default.vtt" srcLang="en" label="English" />
                      </video>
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
                      <Image
                        src={r.thumbnailUrl}
                        alt={r.authorName}
                        fill
                        sizes="(max-width: 1024px) 50vw, 25vw"
                        unoptimized={r.thumbnailUrl.startsWith("data:") || r.thumbnailUrl.endsWith(".svg")}
                        className="object-cover opacity-85"
                      />
                    ) : (
                      <div className="h-full w-full bg-gradient-to-br from-[#01127E] via-[#0A12A1] to-[#0EA5E9]" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute top-3 left-3">
                      <Badge
                        variant={r.platform === "YOUTUBE" ? "destructive" : "aqua"}
                        className={
                          r.platform === "YOUTUBE"
                            ? "gap-1.5 bg-red-700 text-white"
                            : "gap-1.5"
                        }
                      >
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
        </div>
      </div>

      {/* Review Videos & Written Reviews */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full space-y-10 overflow-hidden">
        {/* Review Videos Section */}
        <div ref={reviewVideosRef} className="space-y-5 pt-2">
        <div
          data-visible={reviewVideosVisible}
          className="dk-reveal-top"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            Verified Customer Stories
          </p>
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Review Videos
          </h3>
        </div>

        {reviewVideos.length > 0 ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 w-full">
            {reviewVideos.map((rv, rvIdx) => {
              const cleanUrl = stripTestimonialSectionTag(rv.embedUrl);
              const isDirectVideo = rv.platform === "VIDEO" || isDirectVideoUrl(cleanUrl);
              const isYouTube =
                rv.platform === "YOUTUBE" ||
                Boolean(cleanUrl && /(youtube\.com|youtu\.be)/i.test(cleanUrl));
              const embedSrc = !isDirectVideo
                ? getOfficialEmbedSrc(rv.platform, cleanUrl, "review_video")
                : null;

              return (
                <article
                  key={rv.id}
                  data-visible={reviewVideosVisible}
                  style={{ "--dk-delay": `${Math.min(rvIdx, 7) * 140}ms` } as React.CSSProperties}
                  className="dk-reveal-left flex flex-col gap-2 w-full"
                >
                  <div className="dk-video-frame relative aspect-[9/16] w-full overflow-hidden bg-black shadow-lg">
                    {isYouTube && cleanUrl && (
                      <a
                        href={cleanUrl}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Watch ${rv.authorName} review ${rvIdx + 1} on YouTube`}
                        title="Watch on YouTube"
                        className="absolute top-2.5 right-2.5 z-20 inline-flex size-8 items-center justify-center rounded-full bg-white/95 shadow-md transition-transform hover:scale-110"
                      >
                        <YouTubeIcon className="size-4.5" />
                      </a>
                    )}

                    {isDirectVideo && cleanUrl ? (
                      <video
                        ref={(node) => {
                          videoRefs.current[rv.id] = node;
                        }}
                        src={cleanUrl}
                        poster={rv.thumbnailUrl || undefined}
                        controls
                        playsInline
                        preload={sectionVisited ? "metadata" : "none"}
                        onPlay={() => pauseOtherPlayers(rv.id)}
                        className="h-full w-full object-cover bg-black"
                      >
                        <track kind="captions" src="/captions/default.vtt" srcLang="en" label="English" />
                      </video>
                    ) : sectionVisited ? (
                      embedSrc ? (
                        <iframe
                          ref={(node) => {
                            iframeRefs.current[rv.id] = node;
                          }}
                          src={
                            isYouTube && !embedSrc.includes("enablejsapi=1")
                              ? `${embedSrc}&enablejsapi=1`
                              : embedSrc
                          }
                          title={`${rv.authorName} review video`}
                          className="h-full w-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      ) : cleanUrl ? (
                        <a
                          href={cleanUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="dk-insta-overlay group relative flex h-full w-full items-center justify-center bg-gradient-to-br from-[#01127E] via-[#0A12A1] to-[#0EA5E9]"
                        >
                          {rv.thumbnailUrl && (
                            <Image
                              src={rv.thumbnailUrl}
                              alt={rv.authorName}
                              fill
                              sizes="(max-width: 1024px) 50vw, 25vw"
                              unoptimized={rv.thumbnailUrl.startsWith("data:") || rv.thumbnailUrl.endsWith(".svg")}
                              className="object-cover opacity-80"
                            />
                          )}
                          <span className="relative z-10 flex size-14 items-center justify-center rounded-full bg-white/95 text-primary shadow-xl transition-transform group-hover:scale-105">
                            <Play className="size-6 fill-primary ml-0.5" />
                          </span>
                        </a>
                      ) : null
                    ) : (
                      <div className="relative h-full w-full flex items-center justify-center bg-gradient-to-br from-[#01127E] via-[#0A12A1] to-[#0EA5E9]">
                        {rv.thumbnailUrl && (
                          <Image
                            src={rv.thumbnailUrl}
                            alt={rv.authorName}
                            fill
                            sizes="(max-width: 1024px) 50vw, 25vw"
                            unoptimized={rv.thumbnailUrl.startsWith("data:") || rv.thumbnailUrl.endsWith(".svg")}
                            className="object-cover opacity-85"
                          />
                        )}
                        <span className="relative z-10 flex size-12 items-center justify-center rounded-full bg-white/95 text-primary shadow-lg">
                          <Play className="size-5 fill-primary ml-0.5" />
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="px-0.5 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs sm:text-sm font-bold text-foreground truncate">
                        {rv.authorName}
                      </p>
                      <div className="flex gap-0.5 shrink-0" role="img" aria-label={`Rated ${rv.rating} out of 5`}>
                        {Array.from({ length: rv.rating }).map((_, idx) => (
                          <Star key={idx} className="size-3 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                    </div>
                    {rv.authorRole && (
                      <p className="text-[11px] text-muted-foreground truncate">{rv.authorRole}</p>
                    )}
                    {rv.quote && (
                      <p className="text-xs text-foreground/85 leading-snug line-clamp-2">
                        “{rv.quote}”
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="aqua-card p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-[#F0F7FF] via-white to-[#E6F4FF]">
            <div className="flex items-start gap-3.5">
              <div className="rounded-xl bg-primary/10 p-3 text-primary shrink-0">
                <Video className="size-6" />
              </div>
              <div className="space-y-1">
                <p className="font-bold text-sm sm:text-base text-foreground">
                  Customer Installation &amp; Review Videos
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Watch detailed home installation walkthroughs, live TDS water-test demos, and honest purifier feedback from AquaCare customers.
                </p>
              </div>
            </div>
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 shrink-0 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary-hover transition-colors"
            >
              Share Your Review Video
            </Link>
          </div>
        )}
      </div>

      {/* Written Text Testimonials & Google Business Profile Reviews */}
      <div ref={textReviewsRef} className="space-y-5 pt-2">
        <div
          data-visible={textReviewsVisible}
          className="dk-reveal-top flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Google Reviews
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-800">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              4.9 on Google
            </span>
          </div>
          <a
            href="https://share.google/F8cDciO2gEjCBB9Q7"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-1.5 text-xs font-bold text-primary hover:bg-primary hover:text-white transition-colors"
          >
            View More Reviews on Google
          </a>
        </div>

        {textReviews.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {textReviews.map((t, tIdx) => (
              <div
                key={t.id}
                data-visible={textReviewsVisible}
                style={{ "--dk-delay": `${Math.min(tIdx, 5) * 140}ms` } as React.CSSProperties}
                className="dk-reveal-left aqua-card p-5 space-y-3 flex flex-col justify-between"
              >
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
      </div>
      </div>
    </section>
  );
}
