"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { WaterWaveDivider } from "@aquacare/ui/components/ui/water-motifs";

export function SiteFooter({
  company,
  year = 2026,
}: {
  company?: Record<string, string>;
  year?: number;
}) {
  return (
    <footer className="mt-auto">
      <WaterWaveDivider fill="#01127E" />
      <div className="bg-primary-deep text-white pt-8 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
          {/* Brand & Contact */}
          <div className="space-y-4">
            <div className="inline-block rounded-2xl bg-white px-4 py-2 shadow-sm">
              <img src="/logo.png" alt="AquaCareShop.com" className="h-10 w-auto object-contain" />
            </div>
            <p className="text-xs text-sky-100/90 leading-relaxed">
              {company?.name || "Aqua Care Hi-Tech Systems"} — Authorized water purifier specialist
              since 2008. Genuine RO, UV, Alkaline, Copper & Commercial purification systems.
            </p>
            <div className="space-y-2 text-xs text-sky-100">
              <p className="flex items-start gap-2">
                <MapPin className="size-4 text-sky-300 shrink-0 mt-0.5" />
                <span>
                  {company?.address ||
                    "15A, Shasthir Nagar Main Road, Adambakkam, Chennai, Tamil Nadu - 600088"}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="size-4 text-sky-300 shrink-0" />
                <span>{company?.phonePrimary || "+91-7810002366"}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="size-4 text-sky-300 shrink-0" />
                <span>{company?.email || "aquacarehs@gmail.com"}</span>
              </p>
            </div>
          </div>

          {/* Quick Links & Policies */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-sky-200">Quick Links</h3>
            <ul className="space-y-2 text-xs text-sky-100">
              <li><Link href="/shop" className="hover:text-white hover:underline">Shop All Purifiers</Link></li>
              <li><Link href="/brands" className="hover:text-white hover:underline">Authorized Brands</Link></li>
              <li><Link href="/offers" className="hover:text-white hover:underline">Special Offers & Flash Deals</Link></li>
              <li><Link href="/track-order" className="hover:text-white hover:underline">Track Your Order</Link></li>
              <li><Link href="/faq" className="hover:text-white hover:underline">Water Purifier FAQs</Link></li>
              <li><Link href="/about" className="hover:text-white hover:underline">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-white hover:underline">Contact & Service Desk</Link></li>
            </ul>
          </div>

          {/* Categories & Policies */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-sky-200">Categories & Policies</h3>
            <ul className="space-y-2 text-xs text-sky-100">
              <li><Link href="/shop?category=ro-uv-uf-purifiers" className="hover:text-white hover:underline">RO + UV + UF Purifiers</Link></li>
              <li><Link href="/shop?category=alkaline-copper-purifiers" className="hover:text-white hover:underline">Alkaline & Copper Purifiers</Link></li>
              <li><Link href="/shop?category=under-sink-countertop" className="hover:text-white hover:underline">Under-Sink Systems</Link></li>
              <li><Link href="/shop?category=commercial-ro-plants" className="hover:text-white hover:underline">Commercial RO Plants</Link></li>
              <li><Link href="/shop?category=filters-membranes" className="hover:text-white hover:underline">Filters, Membranes & Spares</Link></li>
              <li className="pt-2 border-t border-white/15 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-sky-200">
                <Link href="/policies/privacy-policy" className="hover:underline">Privacy</Link>
                <Link href="/policies/terms" className="hover:underline">Terms</Link>
                <Link href="/policies/shipping-policy" className="hover:underline">Shipping</Link>
                <Link href="/policies/returns-policy" className="hover:underline">Returns</Link>
                <Link href="/policies/warranty-policy" className="hover:underline">Warranty</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-sky-200/80">
          <p>© {year} Aqua Care Hi-Tech Systems (AquaCareShop.com). All rights reserved.</p>
          <p>Chennai, India</p>
        </div>
      </div>
    </footer>
  );
}
