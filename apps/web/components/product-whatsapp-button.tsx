"use client";

import * as React from "react";
import { formatINR } from "@aquacare/ui/lib/format";
import type { EnrichedProduct } from "@/lib/catalog";

const WHATSAPP_NUMBER = "916383321623";

export function buildWhatsAppUrl(message: string, brand?: string): string {
  const isFromGoogleAds =
    typeof window !== "undefined" && Boolean(sessionStorage.getItem("fromGoogleAds"));
  const tag = isFromGoogleAds ? ` (G-${brand?.trim() || "Web"})` : "";
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message + tag)}`;
}

export function buildProductWhatsAppUrl(product: EnrichedProduct, origin = "https://aquacareshop.com"): string {
  const priceLine =
    product.pricing.discountAmount > 0
      ? `Price: ${formatINR(product.pricing.effectivePrice)} (MRP ${formatINR(product.pricing.mrp)})`
      : `Price: ${formatINR(product.pricing.effectivePrice)}`;

  const lines = [
    "Hi AquaCare! I'm interested in this product:",
    `Product: ${product.name}`,
    product.sku ? `SKU: ${product.sku}` : null,
    priceLine,
    `Link: ${origin}/products/${product.slug}`,
  ].filter(Boolean);

  return buildWhatsAppUrl(lines.join("\n"), product.brand?.name);
}

export function WhatsAppIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2a9.94 9.94 0 0 0-8.46 15.17L2 22l4.98-1.52A9.94 9.94 0 1 0 12.04 2Zm5.8 14.08c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.37-5.15-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.27-.3.6-.38.8-.38h.58c.19 0 .44-.07.69.53.26.62.88 2.15.96 2.31.08.16.13.35.03.56-.1.2-.15.33-.3.51-.15.17-.32.39-.45.52-.15.15-.31.32-.13.62.18.3.79 1.31 1.7 2.12 1.17 1.04 2.15 1.36 2.45 1.51.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.27.1 1.73.82 2.02.97.3.15.5.22.57.35.08.13.08.74-.16 1.42Z" />
    </svg>
  );
}

export function ProductWhatsAppButton({
  product,
  size = "sm",
  className = "",
}: {
  product: EnrichedProduct;
  size?: "sm" | "md";
  className?: string;
}) {
  const sizeClasses =
    size === "md"
      ? "h-11 px-4 text-sm font-bold gap-1.5"
      : "h-8 sm:h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-semibold gap-1";

  const iconSize = size === "md" ? "size-4" : "size-3.5";

  return (
    <a
      href={buildProductWhatsAppUrl(product)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const origin = typeof window !== "undefined" ? window.location.origin : "https://aquacareshop.com";
        window.open(buildProductWhatsAppUrl(product, origin), "_blank", "noopener,noreferrer");
      }}
      aria-label={`Chat on WhatsApp about ${product.name}`}
      title="Enquire on WhatsApp"
      className={`inline-flex items-center justify-center shrink-0 whitespace-nowrap rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white shadow-2xs transition-colors ${sizeClasses} ${className}`}
    >
      <WhatsAppIcon className={iconSize} />
      <span>WhatsApp</span>
    </a>
  );
}
