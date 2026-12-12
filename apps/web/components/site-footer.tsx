"use client";

import Image from "next/image";
import Link from "next/link";
import {
  DEFAULT_FACEBOOK_URL,
  DEFAULT_INSTAGRAM_URL,
  resolveSocialUrl,
} from "@/lib/social";

function FacebookIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 21v-7.5h2.5l.4-3H13.5V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.5v3h2.7V21h3.3Z" />
    </svg>
  );
}

function InstagramIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="5" ry="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function YouTubeIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M22.5 7.2a2.9 2.9 0 0 0-2-2C18.7 4.7 12 4.7 12 4.7s-6.7 0-8.5.5a2.9 2.9 0 0 0-2 2A30 30 0 0 0 1 12a30 30 0 0 0 .5 4.8 2.9 2.9 0 0 0 2 2c1.8.5 8.5.5 8.5.5s6.7 0 8.5-.5a2.9 2.9 0 0 0 2-2A30 30 0 0 0 23 12a30 30 0 0 0-.5-4.8ZM9.8 15.1V8.9l5.5 3.1-5.5 3.1Z" />
    </svg>
  );
}

export function SiteFooter({
  company,
  year = 2026,
}: {
  company?: Record<string, string>;
  year?: number;
}) {
  const email = company?.email?.trim() || "aquacarehs@gmail.com";
  const phoneDisplay = company?.phonePrimary?.trim() || "+91-7810002366";
  const whatsappRaw = (company?.whatsapp?.trim() || phoneDisplay).replace(/\D/g, "");
  const whatsappUrl = whatsappRaw ? `https://wa.me/${whatsappRaw}` : `tel:${phoneDisplay}`;
  const address =
    company?.address?.trim() ||
    "15A, Shasthir Nagar Main Road, Adambakkam, Chennai, Tamil Nadu - 600088";
  const companyName = company?.name?.trim() || "Aqua Care Hi-Tech Systems";
  const gstin = company?.gstin?.trim();

  const facebookUrl = resolveSocialUrl(company?.facebookUrl, DEFAULT_FACEBOOK_URL);
  const instagramUrl = resolveSocialUrl(company?.instagramUrl, DEFAULT_INSTAGRAM_URL);
  const youtubeUrl =
    company?.youtubeUrl?.trim() ||
    "https://www.youtube.com/results?search_query=Aqua+Care+Hi-Tech+Systems";

  return (
    <footer className="mt-auto">
      <div className="bg-primary-deep text-white pt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Top 5-Column Directory Row */}
          <div className="grid grid-cols-2 lg:grid-cols-12 gap-x-6 gap-y-7 lg:gap-8 pb-9 sm:pb-10">
            {/* Brand & Direct Contact */}
            <div className="col-span-2 lg:col-span-4 pb-6 border-b border-white/15 lg:border-b-0 lg:pb-0 space-y-3.5 text-xs text-sky-100/90 leading-relaxed">
              <div className="inline-block rounded-2xl bg-white px-4 py-2 shadow-sm">
                <Image
                  src="/logo.png"
                  alt="AquaCareShop.com"
                  width={140}
                  height={50}
                  className="h-10 w-auto object-contain"
                />
              </div>

              <div className="space-y-2 pt-1">
                <p>
                  <span className="font-semibold text-white">Email us: </span>
                  <a
                    href={`mailto:${email}`}
                    className="underline underline-offset-2 hover:text-white transition-colors"
                  >
                    {email}
                  </a>
                </p>
                <p>
                  <span className="font-semibold text-white">Whatsapp us: </span>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="underline underline-offset-2 hover:text-white transition-colors"
                  >
                    {phoneDisplay}
                  </a>
                </p>
                <p>
                  <span className="font-semibold text-white">Store Address: </span>
                  {address}
                </p>
              </div>
            </div>

            {/* MY ACCOUNT */}
            <div className="col-span-1 lg:col-span-2 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                My Account
              </h3>
              <ul className="space-y-2.5 text-xs text-sky-100/90">
                <li>
                  <Link href="/account" className="hover:text-white hover:underline">
                    My Account
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-white hover:underline">
                    Register / Login
                  </Link>
                </li>
                <li>
                  <Link href="/track-order" className="hover:text-white hover:underline">
                    Track Order
                  </Link>
                </li>
                <li>
                  <Link href="/wishlist" className="hover:text-white hover:underline">
                    Wishlist
                  </Link>
                </li>
              </ul>
            </div>

            {/* FOOTER MENU */}
            <div className="col-span-1 lg:col-span-2 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Policies
              </h3>
              <ul className="space-y-2.5 text-xs text-sky-100/90">
                <li>
                  <Link
                    href="/policies/privacy-policy"
                    className="hover:text-white hover:underline"
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/policies/returns-policy"
                    className="hover:text-white hover:underline"
                  >
                    Refund Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/policies/shipping-policy"
                    className="hover:text-white hover:underline"
                  >
                    Shipping Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/policies/warranty-policy"
                    className="hover:text-white hover:underline"
                  >
                    Warranty Policy
                  </Link>
                </li>
                <li>
                  <Link href="/policies/terms" className="hover:text-white hover:underline">
                    Terms of Service
                  </Link>
                </li>
              </ul>
            </div>

            {/* INFORMATION */}
            <div className="col-span-1 lg:col-span-2 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Information
              </h3>
              <ul className="space-y-2.5 text-xs text-sky-100/90">
                <li>
                  <Link href="/about" className="hover:text-white hover:underline">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-white hover:underline">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="hover:text-white hover:underline">
                    FAQs
                  </Link>
                </li>
                <li>
                  <Link href="/shop" className="hover:text-white hover:underline">
                    All Purifiers
                  </Link>
                </li>
              </ul>
            </div>

            {/* FOLLOW US ON */}
            <div className="col-span-1 lg:col-span-2 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Follow Us On
              </h3>
              <div className="inline-flex items-center border border-white/25 divide-x divide-white/25 rounded-md overflow-hidden bg-white/5">
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Follow AquaCare on Facebook"
                  title="Facebook"
                  className="size-10 flex items-center justify-center text-sky-100 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <FacebookIcon className="size-4" />
                </a>
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Follow AquaCare on Instagram"
                  title="Instagram"
                  className="size-10 flex items-center justify-center text-sky-100 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <InstagramIcon className="size-4" />
                </a>
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Watch AquaCare on YouTube"
                  title="YouTube"
                  className="size-10 flex items-center justify-center text-sky-100 hover:bg-white/15 hover:text-white transition-colors"
                >
                  <YouTubeIcon className="size-4" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & GST Strip */}
        <div className="bg-[#000b52] border-t border-white/15 py-3.5 px-4 text-center text-xs text-sky-100/90">
          All rights reserved by {companyName} (AquaCareShop.com)
          {gstin ? ` | GST no - ${gstin}` : ""} © {year}
        </div>
      </div>
    </footer>
  );
}
