"use client";

import * as React from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { WhatsAppIcon } from "@/components/product-whatsapp-button";
import { useStorefront } from "@/components/storefront-context";

export function ProductShareButton({
  productName,
  productSlug,
  effectivePrice,
}: {
  productName: string;
  productSlug: string;
  effectivePrice: number;
}) {
  const { showToast } = useStorefront();
  const [open, setOpen] = React.useState(false);
  const [copied, setCopied] = React.useState(false);
  const [canNativeShare, setCanNativeShare] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  React.useEffect(() => {
    if (!open) return;
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  function getProductUrl() {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/products/${productSlug}`;
    }
    return `https://aquacareshop.com/products/${productSlug}`;
  }

  async function copyLink(toastMessage = "Product link copied!") {
    const url = getProductUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      showToast(toastMessage);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast("Could not copy link", "error");
    }
  }

  function handleWhatsAppShare() {
    const url = getProductUrl();
    const text = [
      "Take a look at this water purifier on AquaCareShop.com:",
      "",
      `*${productName}*`,
      `Price: *${formatINR(effectivePrice)}*`,
      "",
      url,
    ].join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    setOpen(false);
  }

  function handleFacebookShare() {
    const url = getProductUrl();
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
      "_blank",
      "noopener,noreferrer"
    );
    setOpen(false);
  }

  async function handleInstagramShare() {
    await copyLink("Link copied! Paste it in Instagram");
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
    setOpen(false);
  }

  async function handleNativeShare() {
    const url = getProductUrl();
    try {
      await navigator.share({
        title: productName,
        text: `Take a look at ${productName} (${formatINR(effectivePrice)}) on AquaCareShop.com`,
        url,
      });
      setOpen(false);
    } catch {
      // User cancelled native share
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Share this product"
        aria-expanded={open}
        title="Share"
        className="size-9 rounded-full border border-border/80 bg-white/95 backdrop-blur-xs shadow-md hover:bg-secondary flex items-center justify-center text-foreground transition-colors cursor-pointer"
      >
        <Share2 className="size-4" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-11 w-52 rounded-2xl border border-border bg-white p-1.5 shadow-xl z-30 space-y-0.5 text-xs font-semibold text-foreground"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleWhatsAppShare}
            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-secondary/70 transition-colors text-left cursor-pointer"
          >
            <span className="size-5 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0">
              <WhatsAppIcon className="size-3" />
            </span>
            <span>Share on WhatsApp</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleFacebookShare}
            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-secondary/70 transition-colors text-left cursor-pointer"
          >
            <span className="size-5 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0 font-bold text-[11px]">
              f
            </span>
            <span>Share on Facebook</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleInstagramShare}
            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-secondary/70 transition-colors text-left cursor-pointer"
          >
            <span className="size-5 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="size-3" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span>Share on Instagram</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => copyLink()}
            className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-secondary/70 transition-colors text-left cursor-pointer"
          >
            <span className="size-5 rounded-full bg-secondary text-primary flex items-center justify-center shrink-0">
              {copied ? <Check className="size-3 text-success" /> : <Copy className="size-3" />}
            </span>
            <span>{copied ? "Copied!" : "Copy Link"}</span>
          </button>

          {canNativeShare && (
            <button
              type="button"
              role="menuitem"
              onClick={handleNativeShare}
              className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-secondary/70 transition-colors text-left border-t border-border/60 mt-1 pt-2 cursor-pointer"
            >
              <span className="size-5 rounded-full bg-secondary text-foreground flex items-center justify-center shrink-0">
                <Share2 className="size-3" />
              </span>
              <span>More Apps...</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
