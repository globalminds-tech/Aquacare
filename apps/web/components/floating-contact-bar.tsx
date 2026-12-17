"use client";

import { PhoneCall } from "lucide-react";
import { WhatsAppIcon } from "@/components/product-whatsapp-button";

const PHONE_NUMBER = "+917810002366";
const DEFAULT_WHATSAPP_URL =
  "https://wa.me/917810002366?text=" +
  encodeURIComponent("Hi AquaCare! I would like to know more about your water purifiers and services.");

export function FloatingContactBar() {
  return (
    <div
      aria-label="Quick contact options"
      className="fixed bottom-16 md:bottom-5 right-3 sm:right-5 z-40 flex flex-col items-end gap-2"
    >
      <a
        href={DEFAULT_WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="group inline-flex items-center justify-center rounded-full bg-[#25D366] hover:bg-[#1ebe5d] h-10 min-w-10 sm:h-11 sm:min-w-11 px-2.5 sm:px-3 hover:px-4 text-xs sm:text-sm font-semibold text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5"
      >
        <WhatsAppIcon className="size-4 sm:size-5 shrink-0" />
        <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-200 group-hover:max-w-[110px] group-hover:opacity-100 group-hover:ml-1.5 group-focus-visible:max-w-[110px] group-focus-visible:opacity-100 group-focus-visible:ml-1.5">
          WhatsApp
        </span>
      </a>

      <a
        href={`tel:${PHONE_NUMBER}`}
        aria-label="Call AquaCare"
        className="group inline-flex items-center justify-center rounded-full border border-primary/20 bg-white/95 backdrop-blur-xs h-10 min-w-10 sm:h-11 sm:min-w-11 px-2.5 sm:px-3 hover:px-4 text-xs sm:text-sm font-semibold text-primary shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-secondary"
      >
        <PhoneCall className="size-4 sm:size-5 shrink-0" />
        <span className="max-w-0 opacity-0 overflow-hidden whitespace-nowrap transition-all duration-200 group-hover:max-w-[110px] group-hover:opacity-100 group-hover:ml-1.5 group-focus-visible:max-w-[110px] group-focus-visible:opacity-100 group-focus-visible:ml-1.5">
          Contact Us
        </span>
      </a>
    </div>
  );
}
