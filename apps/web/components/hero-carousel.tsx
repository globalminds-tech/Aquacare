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

const SLOT_WIDTH = 52;

const SPLASH_PARTICLES = [
  { tx: "-16px", ty: "-10px", size: "size-1", delay: "40ms" },
  { tx: "16px", ty: "-10px", size: "size-1", delay: "40ms" },
  { tx: "-22px", ty: "-1px", size: "size-[3px]", delay: "70ms" },
  { tx: "22px", ty: "-1px", size: "size-[3px]", delay: "70ms" },
  { tx: "-9px", ty: "-16px", size: "size-[3.5px]", delay: "20ms" },
  { tx: "9px", ty: "-16px", size: "size-[3.5px]", delay: "20ms" },
] as const;

const DEFAULT_HERO_ASPECT = 3;

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [idx, setIdx] = React.useState(0);
  const [transitionCount, setTransitionCount] = React.useState(0);
  const [aspectMap, setAspectMap] = React.useState<Record<string, number>>({});
  const touchStart = React.useRef<number | null>(null);
  const imgRef = React.useRef<HTMLImageElement | null>(null);

  const activeSlide = slides[idx];
  const activeIsVideo = activeSlide ? isVideoMediaUrl(activeSlide.imageUrl) : false;

  const recordNaturalAspect = React.useCallback((slideId: string, img: HTMLImageElement | null) => {
    if (!img || !img.naturalWidth || !img.naturalHeight) return;
    const ratio = img.naturalWidth / img.naturalHeight;
    setAspectMap((prev) => (prev[slideId] === ratio ? prev : { ...prev, [slideId]: ratio }));
  }, []);

  React.useEffect(() => {
    if (!activeSlide || activeIsVideo) return;
    if (imgRef.current?.complete) {
      recordNaturalAspect(activeSlide.id, imgRef.current);
    }
  }, [activeSlide, activeIsVideo, recordNaturalAspect]);

  const goToSlide = React.useCallback(
    (nextIndex: number) => {
      if (slides.length <= 1) return;
      const normalized = ((nextIndex % slides.length) + slides.length) % slides.length;
      if (normalized === idx) return;
      setIdx(normalized);
      setTransitionCount((c) => c + 1);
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
  const slideAspect = aspectMap[active.id] ?? (isVideo ? 1903 / 595 : DEFAULT_HERO_ASPECT);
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
      <div className="relative w-full aspect-[1903/595] min-h-[200px] max-h-[min(460px,calc(100svh-310px))] overflow-hidden bg-[#e4f4ff]">
        <div
          className="absolute inset-0 flex items-center justify-center overflow-hidden"
          style={{ containerType: "size" }}
        >
          <div
            className="relative shrink-0"
            style={{
              aspectRatio: String(slideAspect),
              width: `max(100cqw, calc(100cqh * ${slideAspect}))`,
            }}
          >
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
                  ref={imgRef}
                  src={active.imageUrl}
                  alt={active.title}
                  draggable={false}
                  onLoad={(e) => recordNaturalAspect(active.id, e.currentTarget)}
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
        </div>

        {/* Arrows & Inside-Banner Water Droplet Indicator */}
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

            <div
              className="absolute bottom-0.5 sm:bottom-1 left-1/2 -translate-x-1/2 z-30 flex justify-center items-center"
              role="tablist"
              aria-label="Hero banner slides"
            >
              <div className="relative inline-flex items-center">
                {/* Circular water ripple + splash burst on every slide selection */}
                {transitionCount > 0 && (
                  <div
                    key={transitionCount}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 h-11 flex items-center justify-center"
                    style={{
                      width: SLOT_WIDTH,
                      transform: `translateX(${idx * SLOT_WIDTH}px)`,
                    }}
                  >
                    {/* Soft blue glow surge */}
                    <span
                      className="absolute size-9 rounded-full bg-[#38BDF8]/40 blur-[7px] translate-y-1"
                      style={{ animation: "aqua-glow-surge 500ms ease-out forwards" }}
                    />
                    {/* Expanding perspective circular water ripples */}
                    <span
                      className="absolute w-12 h-4 translate-y-3 rounded-full border-[1.5px] border-white/90 shadow-[0_0_8px_rgba(56,189,248,0.65)]"
                      style={{ animation: "aqua-water-ripple 500ms cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
                    />
                    <span
                      className="absolute w-14 h-5 translate-y-3 rounded-full border border-[#7DD3FC]/85"
                      style={{ animation: "aqua-water-ripple 500ms cubic-bezier(0.16, 1, 0.3, 1) 70ms forwards" }}
                    />
                    {/* Micro splash particles */}
                    {SPLASH_PARTICLES.map((p, pIdx) => (
                      <span
                        key={pIdx}
                        className={`absolute rounded-full bg-gradient-to-br from-white via-[#BAE6FD] to-[#0EA5E9] shadow-[0_0_5px_rgba(14,165,233,0.6)] opacity-0 ${p.size}`}
                        style={
                          {
                            "--tx": p.tx,
                            "--ty": p.ty,
                            animation: `aqua-splash-drop 500ms cubic-bezier(0.16, 1, 0.3, 1) ${p.delay} forwards`,
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </div>
                )}

                {/* Sliding Glossy Blue Water Droplet + Concentric Water Ripples */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-0 z-20 h-11 flex items-center justify-center"
                  style={{
                    width: SLOT_WIDTH,
                    transform: `translateX(${idx * SLOT_WIDTH}px)`,
                    transition: "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {/* Soft ambient blue pool glow */}
                  <span className="absolute w-14 h-4 translate-y-3 rounded-full bg-[#38BDF8]/45 blur-[6px]" />

                  {/* Concentric glowing perspective ripple rings under droplet */}
                  <svg
                    width="64"
                    height="22"
                    viewBox="0 0 80 28"
                    fill="none"
                    className="absolute translate-y-3 drop-shadow-[0_1px_5px_rgba(14,165,233,0.55)]"
                  >
                    <defs>
                      <radialGradient id="aquaRipplePool" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.45" />
                        <stop offset="65%" stopColor="#0EA5E9" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
                      </radialGradient>
                    </defs>
                    <ellipse cx="40" cy="14" rx="38" ry="11.5" fill="url(#aquaRipplePool)" />
                    <ellipse
                      cx="40"
                      cy="14"
                      rx="35"
                      ry="10.2"
                      stroke="#FFFFFF"
                      strokeOpacity="0.88"
                      strokeWidth="1.4"
                    />
                    <ellipse
                      cx="40"
                      cy="14"
                      rx="24"
                      ry="6.8"
                      stroke="#BAE6FD"
                      strokeOpacity="0.95"
                      strokeWidth="1.5"
                    />
                    <ellipse
                      cx="40"
                      cy="14"
                      rx="13"
                      ry="3.6"
                      stroke="#FFFFFF"
                      strokeOpacity="0.95"
                      strokeWidth="1.4"
                    />
                  </svg>

                  {/* Floating Glossy 3D Blue Teardrop */}
                  <div
                    key={`drop-${transitionCount}`}
                    className="relative -translate-y-1"
                    style={
                      transitionCount > 0
                        ? { animation: "aqua-drop-glide 500ms cubic-bezier(0.22, 1, 0.36, 1)" }
                        : undefined
                    }
                  >
                    <svg
                      width="24"
                      height="30"
                      viewBox="0 0 24 30"
                      fill="none"
                      className="drop-shadow-[0_3px_8px_rgba(1,18,126,0.45)]"
                    >
                      <defs>
                        <radialGradient id="aquaDropletFill" cx="35%" cy="30%" r="72%">
                          <stop offset="0%" stopColor="#E0F2FE" />
                          <stop offset="28%" stopColor="#38BDF8" />
                          <stop offset="68%" stopColor="#0284C7" />
                          <stop offset="100%" stopColor="#013A8A" />
                        </radialGradient>
                      </defs>
                      {/* Glossy 3D Teardrop Body */}
                      <path
                        d="M12 1.8C12 1.8 4 11.4 4 17.6C4 22.4 7.58 26.2 12 26.2C16.42 26.2 20 22.4 20 17.6C20 11.4 12 1.8 12 1.8Z"
                        fill="url(#aquaDropletFill)"
                        stroke="#E0F2FE"
                        strokeWidth="0.9"
                      />
                      {/* Bright ice-white curved specular gloss */}
                      <path
                        d="M9.6 9.6C7.85 12.4 6.85 15.1 6.85 17.4C6.85 19.2 7.45 20.6 8.45 21.7"
                        stroke="white"
                        strokeOpacity="0.92"
                        strokeWidth="1.85"
                        strokeLinecap="round"
                      />
                      {/* Lower caustic glow dot */}
                      <circle cx="14.6" cy="20.6" r="1.2" fill="#E0F2FE" fillOpacity="0.85" />
                    </svg>
                  </div>
                </div>

                {/* Interactive Slide Slots (clean hollow circular rings when inactive) */}
                {slides.map((s, i) => {
                  const isSelected = i === idx;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      aria-label={`Slide ${i + 1}: ${s.title}`}
                      onClick={() => goToSlide(i)}
                      style={{ width: SLOT_WIDTH }}
                      className="group relative z-10 h-11 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]/50 rounded-full"
                    >
                      <span
                        className={`block size-3 rounded-full border-2 transition-all duration-500 ${
                          isSelected
                            ? "opacity-0 scale-50 border-transparent"
                            : "border-[#5D84AA] bg-transparent shadow-[0_0_0_1px_rgba(255,255,255,0.7),0_1px_4px_rgba(1,18,126,0.22)] group-hover:border-[#0284C7] group-hover:scale-125"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
