"use client";

import { PhoneCall } from "lucide-react";
import { buildWhatsAppUrl, WhatsAppIcon } from "@/components/product-whatsapp-button";

const PHONE_NUMBER = "+916383321623";
const DEFAULT_WHATSAPP_MESSAGE =
  "Hi AquaCare! I would like to know more about your water purifiers and services.";
const DEFAULT_WHATSAPP_URL = buildWhatsAppUrl(DEFAULT_WHATSAPP_MESSAGE, "Web");

export function FloatingContactBar() {
  return (
    <div
      aria-label="Quick contact options"
      className="fixed bottom-16 md:bottom-5 right-3 sm:right-5 z-40 flex flex-col items-end gap-2.5"
    >
      <a
        href={DEFAULT_WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => {
          e.preventDefault();
          window.open(buildWhatsAppUrl(DEFAULT_WHATSAPP_MESSAGE, "Web"), "_blank", "noopener,noreferrer");
        }}
        aria-label="Chat on WhatsApp"
        className="group inline-flex items-center justify-center rounded-full bg-[#25D366] hover:bg-[#1ebe5d] h-12 min-w-12 px-3 hover:px-4 sm:hover:px-4.5 text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5"
      >
        <WhatsAppIcon className="size-6 shrink-0" />
        <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-200 group-hover:max-w-[120px] group-hover:opacity-100 group-hover:ml-2 group-focus-visible:max-w-[120px] group-focus-visible:opacity-100 group-focus-visible:ml-2">
          WhatsApp
        </span>
      </a>

      <a
        href={`tel:${PHONE_NUMBER}`}
        aria-label="Call AquaCare"
        className="group inline-flex items-center justify-center rounded-full border border-primary/20 bg-white/95 backdrop-blur-xs h-12 min-w-12 px-3 hover:px-4 sm:hover:px-4.5 text-sm font-semibold text-primary shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-secondary"
      >
        <PhoneCall className="size-6 shrink-0" />
        <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-200 group-hover:max-w-[120px] group-hover:opacity-100 group-hover:ml-2 group-focus-visible:max-w-[120px] group-focus-visible:opacity-100 group-focus-visible:ml-2">
          Contact Us
        </span>
      </a>
    </div>
  );
}
