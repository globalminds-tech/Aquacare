"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Droplets,
  ShieldCheck,
  Wrench,
} from "lucide-react";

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

function renderStyledTitle(title: string) {
  const words = title.trim().split(/\s+/);
  if (words.length <= 2) {
    return <span className="text-primary">{title}</span>;
  }
  const splitAt = Math.max(1, words.length - 2);
  const leading = words.slice(0, splitAt).join(" ");
  const trailing = words.slice(splitAt).join(" ");
  return (
    <>
      <span>{leading} </span>
      <span className="text-primary underline decoration-amber-400 decoration-[3px] underline-offset-8">
        {trailing}
      </span>
    </>
  );
}

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [idx, setIdx] = React.useState(0);
  const touchStart = React.useRef<number | null>(null);

  const activeSlide = slides[idx];
  const activeIsVideo = activeSlide ? isVideoMediaUrl(activeSlide.imageUrl) : false;

  React.useEffect(() => {
    if (slides.length <= 1 || activeIsVideo) return;
    const t = setTimeout(() => {
      setIdx((i) => (i + 1) % slides.length);
    }, 5500);
    return () => clearTimeout(t);
  }, [slides.length, activeIsVideo, idx]);

  if (slides.length === 0) return null;
  const active = slides[idx]!;
  const isVideo = isVideoMediaUrl(active.imageUrl);
  const focalStyle = {
    objectPosition: `${active.positionX ?? 50}% ${active.positionY ?? 50}%`,
  };
  const mediaFrameClass =
    "h-52 sm:h-64 md:h-72 lg:h-80 xl:h-[340px] w-full max-w-sm lg:max-w-md rounded-2xl shadow-lg border border-white/90";

  function prev() {
    setIdx((i) => (i - 1 + slides.length) % slides.length);
  }
  function next() {
    setIdx((i) => (i + 1) % slides.length);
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
      <div
        className="relative w-full min-h-[320px] sm:min-h-[360px] md:min-h-[390px] lg:h-[420px] xl:h-[460px] 2xl:h-[500px] flex items-center bg-cover bg-center overflow-hidden"
        style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
      >
        <div className="relative z-10 w-full max-w-7xl mx-auto px-12 sm:px-14 lg:px-16 py-6 sm:py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-6 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/90 px-3.5 py-1 text-xs font-bold text-primary shadow-xs border border-white">
              <ShieldCheck className="size-4 text-success" />
              Authorized Water Purifier Specialists Since 2008
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-[40px] font-extrabold tracking-tight text-foreground leading-tight">
              {renderStyledTitle(active.title)}
            </h1>
            {active.subtitle && (
              <p className="text-sm sm:text-base text-foreground/80 max-w-lg leading-relaxed font-medium">
                {active.subtitle}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={active.ctaUrl || "/shop"}
                className="inline-flex items-center gap-2 rounded-full bg-success hover:bg-[#258220] px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all"
              >
                <span>{active.ctaText || "Shop Purifiers"}</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/offers"
                className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-white/90 px-5 py-2.5 text-sm font-bold text-primary hover:bg-primary hover:text-white transition-colors"
              >
                View Flash Offers
              </Link>
            </div>
            <div className="pt-1 flex flex-wrap gap-4 text-xs font-semibold text-foreground/90">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 text-success" /> 100% Genuine Units
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Wrench className="size-4 text-primary" /> Free Installation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-accent" /> GST Invoice &amp; Warranty
              </span>
            </div>
          </div>

          {/* Right Visual Card (Image or Video) + Feature Pills */}
          <div className="lg:col-span-6 flex items-center justify-center lg:justify-end gap-4">
            {isVideo ? (
              <video
                key={active.id}
                src={active.imageUrl}
                autoPlay
                muted
                playsInline
                onEnded={() => {
                  if (slides.length > 1) next();
                }}
                className={`${mediaFrameClass} object-cover bg-black block`}
                style={focalStyle}
              />
            ) : (
              <Link
                href={active.ctaUrl || "/shop"}
                className={`block relative overflow-hidden bg-white ${mediaFrameClass}`}
              >
                <img
                  src={active.imageUrl}
                  alt={active.title}
                  className="h-full w-full object-cover"
                  style={focalStyle}
                />
              </Link>
            )}
            <div className="hidden xl:flex flex-col gap-3 shrink-0">
              <div className="flex items-center gap-2.5 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-2 shadow-xs border border-white/80 text-xs font-bold text-foreground">
                <span className="flex size-7 items-center justify-center rounded-full bg-sky-500 text-white font-extrabold text-[11px]">
                  pH+
                </span>
                pH Balance
              </div>
              <div className="flex items-center gap-2.5 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-2 shadow-xs border border-white/80 text-xs font-bold text-foreground">
                <span className="flex size-7 items-center justify-center rounded-full bg-amber-600 text-white font-extrabold text-[11px]">
                  Cu
                </span>
                Active Copper
              </div>
              <div className="flex items-center gap-2.5 rounded-full bg-white/75 backdrop-blur-xs px-3.5 py-2 shadow-xs border border-white/80 text-xs font-bold text-foreground">
                <span className="flex size-7 items-center justify-center rounded-full bg-primary text-white">
                  <Droplets className="size-3.5" />
                </span>
                <span>
                  Safer &amp;
                  <br />
                  Healthier Water
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous banner"
              className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-20 rounded-full bg-white/95 size-8 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white transition-transform hover:scale-105"
            >
              <ChevronLeft className="size-4 text-foreground" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next banner"
              className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 rounded-full bg-white/95 size-8 sm:size-10 flex items-center justify-center shadow-md border border-border/80 hover:bg-white transition-transform hover:scale-105"
            >
              <ChevronRight className="size-4 text-foreground" />
            </button>
          </>
        )}
      </div>

      {/* Dots Strip */}
      {slides.length > 1 && (
        <div className="flex justify-center items-center gap-2 py-2.5 bg-[#F1F8FE]">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setIdx(i)}
              aria-label={`Slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === idx ? "w-7 bg-primary" : "w-2 bg-primary/25 hover:bg-primary/45"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
