"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type HeroSlide = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  positionX?: number;
  positionY?: number;
  ctaText: string | null;
  ctaUrl: string | null;
};

function isVideoMediaUrl(url: string): boolean {
  const clean = url.split("?")[0]?.toLowerCase() ?? "";
  return (
    clean.endsWith(".mp4") ||
    clean.endsWith(".webm") ||
    clean.endsWith(".mov") ||
    clean.endsWith(".m4v")
  );
}

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [idx, setIdx] = React.useState(0);
  const touchStart = React.useRef<number | null>(null);

  const activeSlide = slides[idx];
  const activeIsVideo = activeSlide ? isVideoMediaUrl(activeSlide.imageUrl) : false;

  const goToSlide = React.useCallback(
    (nextIndex: number) => {
      if (slides.length <= 1) return;
      const normalized = ((nextIndex % slides.length) + slides.length) % slides.length;
      if (normalized === idx) return;
      setIdx(normalized);
    },
    [idx, slides.length]
  );

  React.useEffect(() => {
    if (slides.length <= 1 || activeIsVideo) return;
    const t = setTimeout(() => {
      goToSlide(idx + 1);
    }, 5500);
    return () => clearTimeout(t);
  }, [slides.length, activeIsVideo, idx, goToSlide]);

  if (slides.length === 0) return null;
  const active = slides[idx]!;
  const isVideo = isVideoMediaUrl(active.imageUrl);
  const isBakedShopNowBanner = !isVideo && active.imageUrl.includes("ed50bafe");
  const isBakedExploreBanner = !isVideo && active.imageUrl.includes("a31346ad");
  const hasBakedCtaButton = isBakedShopNowBanner || isBakedExploreBanner;
  const ctaButtonBounds = isBakedExploreBanner
    ? "left-[6.22%] top-[61.52%] w-[15.25%] h-[8.41%]"
    : "left-[6.35%] top-[61.19%] w-[16.16%] h-[10.64%]";
  const focalStyle = {
    objectPosition: `${active.positionX ?? 50}% ${active.positionY ?? 50}%`,
  };

  function prev() {
    goToSlide(idx - 1);
  }
  function next() {
    goToSlide(idx + 1);
  }

  return (
    <section
      className="relative w-full overflow-hidden bg-[#F1F8FE] border-b border-border"
      onTouchStart={(e) => {
        touchStart.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStart.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStart.current;
        if (dx > 45) prev();
        else if (dx < -45) next();
        touchStart.current = null;
      }}
    >
      <div className="relative w-full aspect-[1903/595] min-h-[160px] sm:min-h-0 overflow-hidden bg-[#e4f4ff]">
        <div className="relative w-full h-full">
          <h1 className="sr-only">{active.title}</h1>
          {isVideo ? (
            <Link
              href={active.ctaUrl || "/shop"}
              aria-label={active.title}
              className="block w-full h-full"
            >
              <video
                key={active.id}
                src={active.imageUrl}
                autoPlay
                muted
                playsInline
                onEnded={() => {
                  if (slides.length > 1) next();
                }}
                className="w-full h-full object-cover block"
                style={focalStyle}
              />
            </Link>
          ) : (
            <>
              <img
                src={active.imageUrl}
                alt={active.title}
                draggable={false}
                className="w-full h-full object-cover block select-none pointer-events-none"
                style={focalStyle}
              />
              {hasBakedCtaButton ? (
                <Link
                  href={active.ctaUrl || "/shop"}
                  role="button"
                  aria-label={active.ctaText || active.title}
                  className={`absolute ${ctaButtonBounds} z-20 rounded-full cursor-pointer border border-white/60 bg-gradient-to-b from-white/25 via-transparent to-black/15 shadow-[0_6px_16px_rgba(21,128,61,0.45),inset_0_1px_1px_rgba(255,255,255,0.65)] transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.03] hover:border-white hover:from-white/35 hover:to-transparent hover:shadow-[0_10px_24px_rgba(22,163,74,0.65),0_0_0_2px_rgba(255,255,255,0.85)] active:translate-y-0.5 active:scale-[0.97] active:shadow-[0_2px_8px_rgba(21,128,61,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2`}
                />
              ) : active.ctaText?.trim() ? (
                <Link
                  href={active.ctaUrl || "/shop"}
                  className="absolute left-[6.3%] bottom-[16%] z-20 inline-flex items-center gap-2 rounded-full bg-success hover:bg-[#15803d] px-5 py-2 sm:px-7 sm:py-2.5 text-xs sm:text-sm font-bold text-white shadow-[0_6px_18px_rgba(21,128,61,0.45)] border border-white/50 transition-all hover:-translate-y-0.5 active:scale-[0.97]"
                >
                  <span>{active.ctaText}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              ) : null}
            </>
          )}
        </div>

        {/* Navigation Arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous banner"
              className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-30 rounded-full bg-white/95 size-9 sm:size-10 flex items-center justify-center shadow-[0_4px_14px_rgba(1,18,126,0.2)] border border-[#0A12A1]/20 text-[#0A12A1] hover:bg-[#0A12A1] hover:text-white transition-all hover:scale-105"
            >
              <ChevronLeft className="size-4 sm:size-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next banner"
              className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-30 rounded-full bg-white/95 size-9 sm:size-10 flex items-center justify-center shadow-[0_4px_14px_rgba(1,18,126,0.2)] border border-[#0A12A1]/20 text-[#0A12A1] hover:bg-[#0A12A1] hover:text-white transition-all hover:scale-105"
            >
              <ChevronRight className="size-4 sm:size-5" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
