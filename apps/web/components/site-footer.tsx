"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { WaterWaveDivider } from "@aquacare/ui/components/ui/water-motifs";

export function SiteFooter({
  company,
}: {
  company?: Record<string, string>;
}) {
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<string | null>(null);

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const d = await res.json();
    if (res.ok) {
      setStatus("Subscribed! Watch your inbox for pure water deals.");
      setEmail("");
    } else {
      setStatus(d.error || "Could not subscribe");
    }
  }

  return (
    <footer className="mt-auto">
      <WaterWaveDivider fill="#01127E" />
      <div className="bg-primary-deep text-white pt-8 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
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

          {/* Newsletter & Payment Badges */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-sky-200">
              Subscribe for Filter & Offer Alerts
            </h3>
            <form onSubmit={subscribe} className="flex items-center rounded-full bg-white p-1 shadow-sm">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                className="flex-1 bg-transparent px-3.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Subscribe"
                className="flex size-8 items-center justify-center rounded-full bg-success text-white hover:bg-[#258220] transition-colors"
              >
                <ArrowRight className="size-4" />
              </button>
            </form>
            {status && <p className="text-xs text-sky-200">{status}</p>}

            <div className="space-y-2 pt-2">
              <p className="text-[11px] font-semibold text-sky-200 flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-emerald-400" />
                100% Secure Payments & GST Billing
              </p>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                {["Razorpay", "UPI", "Visa / Mastercard", "NetBanking", "Cash on Delivery"].map((p) => (
                  <span key={p} className="rounded-md border border-white/20 bg-white/10 px-2 py-1">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-sky-200/80">
          <p>© {new Date().getFullYear()} Aqua Care Hi-Tech Systems (AquaCareShop.com). All rights reserved.</p>
          <p>GSTIN: {company?.gstin || "33AABCA8812K1Z9"} · Chennai, India</p>
        </div>
      </div>
    </footer>
  );
}
