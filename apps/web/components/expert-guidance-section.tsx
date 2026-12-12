"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronRight,
  Droplets,
  Globe,
  Headphones,
  Home,
  Phone,
  Play,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

function WhatsAppBadgeIcon({ className = "size-6" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full bg-[#25D366] text-white shadow-xs shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="currentColor" className="size-3.5">
        <path d="M12.04 2a9.94 9.94 0 0 0-8.46 15.17L2 22l4.98-1.52A9.94 9.94 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.37-5.15-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.27-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.53.26.62.88 2.15.96 2.31.08.16.13.35.03.56-.1.2-.15.33-.3.51-.15.17-.32.39-.45.52-.15.15-.31.32-.13.62.18.3.79 1.31 1.7 2.12 1.17 1.04 2.15 1.36 2.45 1.51.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.27.1 1.73.82 2.02.97.3.15.5.22.57.35.08.13.08.74-.16 1.42Z" />
      </svg>
    </span>
  );
}

function getYouTubeEmbedUrl(url: string): string | null {
  const shortsMatch = url.match(/shorts\/([a-zA-Z0-9_-]+)/);
  const watchMatch = url.match(/[?&]v=([a-zA-Z0-9_-]+)/);
  const youtuMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
  const id = shortsMatch?.[1] || watchMatch?.[1] || youtuMatch?.[1];
  return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&playsinline=1` : null;
}

export type ExpertGuidanceSettings = {
  videoUrl?: string;
  badgeText?: string;
  title?: string;
  highlightText?: string;
  description?: string;
  ctaText?: string;
};

export function ExpertGuidanceSection({
  company = {},
  settings = {},
}: {
  company?: Record<string, string>;
  settings?: ExpertGuidanceSettings;
}) {
  const sectionRef = React.useRef<HTMLElement | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const [isNearViewport, setIsNearViewport] = React.useState(false);
  const [showEndCard, setShowEndCard] = React.useState(false);

  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el || isNearViewport || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px", threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [isNearViewport]);

  React.useEffect(() => {
    if (!isNearViewport || !videoRef.current) return;
    void videoRef.current.play().catch(() => {});
  }, [isNearViewport]);

  const phonePrimary = company.phonePrimary?.trim() || "+91-7810002366";
  const whatsappRaw = company.whatsapp?.trim() || phonePrimary;
  const digits = whatsappRaw.replace(/\D/g, "") || "917810002366";
  const websiteLabel = company.brandName?.trim() || "AquaCareShop.com";
  const companyName = company.name?.trim() || "Aqua Care Hi-Tech Systems";

  const waText = encodeURIComponent(
    "Hi Aqua Care, I need free expert advice to choose the right water purifier."
  );
  const waHref = `https://wa.me/${digits}?text=${waText}`;

  const videoUrl = settings.videoUrl?.trim() || "";
  const youTubeEmbed = videoUrl ? getYouTubeEmbedUrl(videoUrl) : null;

  const oldTitle = "Get Free Advice for the Right";
  const oldDesc =
    "Not sure which purifier to choose? Our experts are here to help you pick the best RO, UV, UF or Alkaline solution for your home or office.";
  const oldCta = "Get Free Advice on WhatsApp";

  const badgeText =
    settings.badgeText?.trim() && settings.badgeText.trim() !== "EXPERT GUIDANCE"
      ? settings.badgeText.trim()
      : "FREE EXPERT ADVICE";
  const title =
    settings.title?.trim() && settings.title.trim() !== oldTitle
      ? settings.title.trim()
      : "Find Your Perfect";
  const highlightText = settings.highlightText?.trim() || "Water Purifier";
  const description =
    settings.description?.trim() && settings.description.trim() !== oldDesc
      ? settings.description.trim()
      : "Expert RO, UV & Alkaline guidance tailored to your water.";
  const ctaText =
    settings.ctaText?.trim() && settings.ctaText.trim() !== oldCta
      ? settings.ctaText.trim()
      : "Chat Free on WhatsApp";

  function handleReplay() {
    setShowEndCard(false);
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    void el.play().catch(() => {});
  }

  return (
    <section ref={sectionRef} className="w-full py-1">
      <div className="relative w-full overflow-hidden bg-gradient-to-br from-[#ffffff] via-[#f4faff] to-[#e4f3ff]">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 lg:min-h-[250px] items-stretch">
          {/* Left Content Column (compact height, aligned with max-w-7xl left edge) */}
          <div className="w-full max-w-7xl mx-auto lg:mx-0 lg:max-w-[40rem] lg:ml-auto px-4 sm:px-6 lg:pr-8 py-5 lg:py-6 flex flex-col justify-center space-y-2.5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100/95 border border-sky-200/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                <Droplets className="size-3 text-[#0EA5E9]" />
                {badgeText}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold leading-tight tracking-tight text-foreground">
              {title} <span className="text-[#0EA5E9]">{highlightText}</span>
            </h2>

            <p className="text-xs sm:text-[13px] text-muted-foreground leading-snug max-w-md">
              {description}
            </p>

            {/* 3 Compact Highlight Badges */}
            <div className="flex flex-wrap gap-2 pt-0.5">
              {[
                { icon: Headphones, label: "1-on-1 Expert" },
                { icon: ShieldCheck, label: "Exact TDS Match" },
                { icon: Home, label: "Home & Office" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-1.5 rounded-xl bg-white/85 border border-sky-100 px-2.5 py-1.5 shadow-2xs"
                  >
                    <span className="inline-flex size-6 items-center justify-center rounded-lg bg-sky-100/90 text-primary shrink-0">
                      <Icon className="size-3.5" />
                    </span>
                    <span className="text-[10px] sm:text-[11px] font-bold leading-tight text-foreground">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Primary WhatsApp CTA Button */}
            <div className="pt-0.5">
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-[#01127E] to-[#0A12A1] hover:from-[#0A12A1] hover:to-[#0f24c8] px-4 py-2 text-xs font-bold text-white shadow-[0_8px_20px_-6px_rgba(1,18,126,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0"
              >
                <WhatsAppBadgeIcon className="size-5.5" />
                <span>{ctaText}</span>
                <ChevronRight className="size-3.5 shrink-0" />
              </a>
            </div>
          </div>

          {/* Right Full-Bleed Video Column */}
          <div className="relative w-full min-h-[240px] sm:min-h-[280px] lg:min-h-full bg-[#07153a] overflow-hidden">
            {youTubeEmbed ? (
              isNearViewport ? (
                <iframe
                  src={youTubeEmbed}
                  title="AquaCare Expert Water Purifier Guidance Video"
                  className="lg:absolute lg:inset-0 h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : null
            ) : videoUrl ? (
              <>
                <video
                  ref={videoRef}
                  src={isNearViewport ? videoUrl : undefined}
                  muted
                  playsInline
                  controls
                  preload={isNearViewport ? "metadata" : "none"}
                  onPlay={() => setShowEndCard(false)}
                  onEnded={() => setShowEndCard(true)}
                  className="lg:absolute lg:inset-0 h-full w-full object-cover object-center bg-black block"
                >
                  <track kind="captions" src="/captions/default.vtt" srcLang="en" label="English" />
                </video>

                {showEndCard && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3.5 bg-gradient-to-br from-[#01127E]/95 via-[#07153a]/95 to-[#0A12A1]/95 p-5 text-center text-white backdrop-blur-xs">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                        {companyName}
                      </p>
                      <h3 className="text-base sm:text-lg font-extrabold leading-snug">
                        Explore Purifiers &amp; Book Free Consultation
                      </h3>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <Link
                        href="/shop"
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#01127E] shadow-md hover:bg-sky-50 transition-colors"
                      >
                        <Globe className="size-3.5" />
                        <span>Visit {websiteLabel}</span>
                      </Link>
                      <a
                        href={`tel:${phonePrimary.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0EA5E9] px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-[#0284c7] transition-colors"
                      >
                        <Phone className="size-3.5" />
                        <span>{phonePrimary}</span>
                      </a>
                    </div>

                    <button
                      type="button"
                      onClick={handleReplay}
                      className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-sky-200 hover:text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="size-3" />
                      <span>Replay Video</span>
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="lg:absolute lg:inset-0 h-full w-full flex flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-[#01127E] via-[#0A12A1] to-[#0EA5E9] p-5 text-center text-white">
                <span className="flex size-12 items-center justify-center rounded-full bg-white/95 text-primary shadow-xl">
                  <Play className="size-5 fill-primary ml-0.5" />
                </span>
                <div className="space-y-1 max-w-xs">
                  <p className="text-xs sm:text-sm font-bold">TDS &amp; Purifier Selection Video</p>
                  <p className="text-[11px] text-sky-100/85">
                    See how our specialists recommend the ideal RO, UV, or Alkaline purifier for your water source.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
