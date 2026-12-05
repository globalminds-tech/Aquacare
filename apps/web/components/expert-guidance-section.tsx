import { ChevronRight, Droplets, Headphones, Home, Play, ShieldCheck } from "lucide-react";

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
  whatsappNumber,
  settings = {},
}: {
  whatsappNumber: string;
  settings?: ExpertGuidanceSettings;
}) {
  const digits = whatsappNumber.replace(/\D/g, "") || "917810002366";
  const waText = encodeURIComponent(
    "Hi Aqua Care, I need free expert advice to choose the right water purifier."
  );
  const waHref = `https://wa.me/${digits}?text=${waText}`;

  const videoUrl = settings.videoUrl?.trim() || "";
  const youTubeEmbed = videoUrl ? getYouTubeEmbedUrl(videoUrl) : null;

  const badgeText = settings.badgeText?.trim() || "EXPERT GUIDANCE";
  const title = settings.title?.trim() || "Get Free Advice for the Right";
  const highlightText = settings.highlightText?.trim() || "Water Purifier";
  const description =
    settings.description?.trim() ||
    "Not sure which purifier to choose? Our experts are here to help you pick the best RO, UV, UF or Alkaline solution for your home or office.";
  const ctaText = settings.ctaText?.trim() || "Get Free Advice on WhatsApp";

  return (
    <section className="w-full py-2">
      <div className="relative w-full overflow-hidden bg-gradient-to-br from-[#ffffff] via-[#f4faff] to-[#e4f3ff]">
        {/* Soft decorative aqua waves along bottom edge */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 sm:h-20 w-full opacity-55"
        >
          <path
            d="M0,78 C180,35 340,110 560,72 C790,32 990,95 1200,45 L1200,120 L0,120 Z"
            fill="#bae6fd"
            fillOpacity="0.45"
          />
          <path
            d="M0,98 C240,68 480,115 760,82 C960,58 1090,96 1200,72 L1200,120 L0,120 Z"
            fill="#7dd3fc"
            fillOpacity="0.28"
          />
        </svg>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 lg:min-h-[480px] items-stretch">
          {/* Left Content Column (aligned with max-w-7xl container edge) */}
          <div className="w-full max-w-7xl mx-auto lg:mx-0 lg:max-w-[40rem] lg:ml-auto px-4 sm:px-6 lg:pr-10 py-10 sm:py-12 lg:py-14 flex flex-col justify-center space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100/95 border border-sky-200/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary">
                <Droplets className="size-3.5 text-[#0EA5E9]" />
                {badgeText}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-[2rem] font-extrabold leading-tight tracking-tight text-foreground">
              {title}{" "}
              <span className="text-[#0EA5E9]">{highlightText}</span>
            </h2>

            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-xl">
              {description}
            </p>

            {/* 3 Highlight Badges */}
            <div className="flex flex-wrap gap-2.5 sm:gap-3 pt-1">
              {[
                { icon: Headphones, label: "Personal Advice" },
                { icon: ShieldCheck, label: "Right Recommendation" },
                { icon: Home, label: "Home & Office" },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-center gap-2 rounded-2xl bg-white/85 border border-sky-100 px-3 py-2 shadow-2xs"
                  >
                    <span className="inline-flex size-8 items-center justify-center rounded-xl bg-sky-100/90 text-primary shrink-0">
                      <Icon className="size-4" />
                    </span>
                    <span className="text-[11px] font-bold leading-tight text-foreground">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Primary WhatsApp CTA Button */}
            <div className="pt-1">
              <a
                href={waHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-[#01127E] to-[#0A12A1] hover:from-[#0A12A1] hover:to-[#0f24c8] px-4 py-2.5 sm:px-5 sm:py-3 text-xs sm:text-sm font-bold text-white shadow-[0_10px_24px_-6px_rgba(1,18,126,0.45)] transition-all hover:-translate-y-0.5 active:translate-y-0"
              >
                <WhatsAppBadgeIcon className="size-6 sm:size-7" />
                <span>{ctaText}</span>
                <ChevronRight className="size-4 shrink-0" />
              </a>
            </div>
          </div>

          {/* Right Full-Bleed Video Column (covers the entire right half top-to-bottom & edge-to-edge) */}
          <div className="relative w-full min-h-[340px] sm:min-h-[420px] lg:min-h-full bg-[#07153a] overflow-hidden">
            {youTubeEmbed ? (
              <iframe
                src={youTubeEmbed}
                title="AquaCare Expert Water Purifier Guidance Video"
                className="lg:absolute lg:inset-0 h-full w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            ) : videoUrl ? (
              <video
                src={videoUrl}
                autoPlay
                muted
                loop
                playsInline
                controls
                preload="metadata"
                className="lg:absolute lg:inset-0 h-full w-full object-cover object-center bg-black block"
              />
            ) : (
              <div className="lg:absolute lg:inset-0 h-full w-full flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#01127E] via-[#0A12A1] to-[#0EA5E9] p-6 text-center text-white">
                <span className="flex size-14 items-center justify-center rounded-full bg-white/95 text-primary shadow-xl">
                  <Play className="size-6 fill-primary ml-0.5" />
                </span>
                <div className="space-y-1 max-w-xs">
                  <p className="text-sm font-bold">TDS &amp; Purifier Selection Video</p>
                  <p className="text-xs text-sky-100/85">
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

