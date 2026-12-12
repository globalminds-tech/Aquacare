"use client";

import * as React from "react";
import { Award, Check, Layers, MapPin, ShieldCheck, Star, Truck, Users } from "lucide-react";

type ReviewSnippet = {
  id: string;
  authorName: string;
  quote: string;
  rating: number;
};

const TOP_TICKER_ITEMS = [
  "4 Lakhs+ Happy Customers",
  "3 Branches Across Chennai",
  "20+ Years Experience",
  "130+ Purifier Models",
  "Genuine Products Only",
  "Free Delivery & Installation",
  "1-Year Warranty & Unlimited Free Service",
  "Competitive Prices",
];

const FALLBACK_REVIEWS: ReviewSnippet[] = [
  {
    id: "fallback-1",
    authorName: "Ramesh Iyer",
    quote: "Zero hassle installation and live TDS testing at our home in Adambakkam.",
    rating: 5,
  },
  {
    id: "fallback-2",
    authorName: "Divya Menon",
    quote: "Crystal clear drinking water even with high TDS borewell supply.",
    rating: 5,
  },
  {
    id: "fallback-3",
    authorName: "Karthik & Sneha",
    quote: "Guided us to pick the right alkaline purifier and completed installation the same day.",
    rating: 5,
  },
  {
    id: "fallback-4",
    authorName: "Lakshmi Narayanan",
    quote: "Genuine brand models, transparent pricing and prompt AMC service support.",
    rating: 5,
  },
];

const HIGHLIGHT_CARDS = [
  { icon: Users, label: "4 Lakhs+ Customers" },
  { icon: MapPin, label: "3 Branches" },
  { icon: Award, label: "20+ Years Experience" },
  { icon: Layers, label: "130+ Purifier Models" },
  { icon: ShieldCheck, label: "Genuine Products Only" },
  { icon: Truck, label: "Free Delivery & Installation" },
];

export function TrustHighlightMarquee({ reviews }: { reviews: ReviewSnippet[] }) {
  const reviewItems = React.useMemo(() => {
    const clean = reviews.filter((r) => r.quote.trim().length > 0);
    if (clean.length >= 3) return clean;
    const seen = new Set(clean.map((r) => r.authorName.toLowerCase()));
    const merged = [...clean];
    for (const item of FALLBACK_REVIEWS) {
      if (!seen.has(item.authorName.toLowerCase())) {
        merged.push(item);
      }
    }
    return merged;
  }, [reviews]);

  const topHalf = React.useMemo(() => [...TOP_TICKER_ITEMS, ...TOP_TICKER_ITEMS], []);
  const bottomHalf = React.useMemo(() => [...reviewItems, ...reviewItems], [reviewItems]);

  return (
    <section className="w-full mt-4 sm:mt-6 pt-4 pb-8 sm:pb-10 space-y-6" aria-label="Customer trust & highlights">
      {/* Top Auto-Scrolling Ticker */}
      <div className="w-full overflow-hidden border-y border-sky-200/80 bg-[#eaf4ff] py-2.5 aqua-marquee-container">
        <div className="aqua-marquee-track">
          {[0, 1].map((dupIdx) => (
            <div
              key={dupIdx}
              aria-hidden={dupIdx === 1}
              className="flex items-center gap-8 sm:gap-12 pr-8 sm:pr-12 shrink-0"
            >
              {topHalf.map((text, idx) => (
                <span
                  key={`${dupIdx}-${idx}`}
                  className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-primary whitespace-nowrap"
                >
                  <Check className="size-3.5 text-primary stroke-[2.5] shrink-0" />
                  <span>{text}</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Center Solid Cards Row */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {HIGHLIGHT_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl bg-gradient-to-b from-[#0b1b8c] to-[#06115c] text-white px-4 py-5 flex flex-col items-center justify-center text-center gap-2.5 shadow-[0_10px_22px_-8px_rgba(1,18,126,0.45)] transition-transform duration-200 hover:-translate-y-0.5"
              >
                <Icon className="size-8 text-white stroke-[1.5] shrink-0" />
                <p className="text-xs sm:text-[13px] font-semibold leading-snug tracking-tight">
                  {card.label}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Auto-Scrolling Google Reviews Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-xl border border-sky-300/70 bg-[#eef6ff] p-1.5 flex items-center overflow-hidden shadow-xs">
          {/* Pinned Google Rating Badge */}
          <div className="rounded-lg bg-[#07156e] text-white px-3.5 py-2 flex items-center gap-2.5 sm:gap-3 shrink-0 shadow-xs z-10">
            <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span className="text-xl sm:text-2xl font-extrabold leading-none">4.8</span>
            <span className="h-7 w-px bg-white/25" />
            <div className="leading-tight">
              <p className="text-[11px] font-bold whitespace-nowrap">Google Reviews</p>
              <div className="flex items-center gap-0.5 mt-0.5" role="img" aria-label="4.8 out of 5 stars">
                {[1, 2, 3, 4, 5].map((starIdx) => (
                  <Star
                    key={starIdx}
                    className={`size-3 ${
                      starIdx <= 4
                        ? "fill-amber-400 text-amber-400"
                        : "fill-amber-400/50 text-amber-400/70"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Scrolling Customer Review Quotes */}
          <div className="flex-1 overflow-hidden ml-3 sm:ml-4 aqua-marquee-container">
            <div className="aqua-marquee-track-slow">
              {[0, 1].map((dupIdx) => (
                <div
                  key={dupIdx}
                  aria-hidden={dupIdx === 1}
                  className="flex items-center gap-6 pr-6 shrink-0"
                >
                  {bottomHalf.map((review, idx) => (
                    <React.Fragment key={`${dupIdx}-${review.id}-${idx}`}>
                      <span className="inline-flex items-center gap-2 text-xs sm:text-sm text-foreground whitespace-nowrap">
                        <span className="font-bold text-primary/70 text-base leading-none">&ldquo;</span>
                        <span>{review.quote}</span>
                        <span className="font-bold text-primary/70 text-base leading-none">&rdquo;</span>
                        <span className="font-bold text-primary uppercase tracking-wide text-[11px] sm:text-xs ml-1">
                          {review.authorName}
                        </span>
                      </span>
                      <span className="text-primary/50 text-xs select-none" aria-hidden="true">
                        ✦
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
