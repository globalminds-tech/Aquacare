"use client";

import * as React from "react";
import {
  Droplet,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  Send,
  Tag,
  User,
} from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import {
  PHONE_HTML_PATTERN,
  PHONE_VALIDATION_MESSAGE,
  isValidPhone,
} from "@aquacare/ui/lib/validation";
import { Label } from "@aquacare/ui/components/ui/label";
import { Textarea } from "@aquacare/ui/components/ui/textarea";

export function ContactClient({ company }: { company: Record<string, string> }) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [status, setStatus] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = React.useState(false);

  const companyDisplayName =
    (company.name || "Aqua Care Hi-Tech System").replace(/\bSystems\b/g, "System");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);

    const trimmedPhone = phone.trim();

    if (!trimmedPhone || !isValidPhone(trimmedPhone)) {
      setStatus({ ok: false, text: PHONE_VALIDATION_MESSAGE });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone: trimmedPhone, subject, message }),
      });
      const d = await res.json();
      if (res.ok) {
        setStatus({ ok: true, text: "Message received! Our water care team will reach out shortly." });
        setName("");
        setPhone("");
        setSubject("");
        setMessage("");
      } else {
        setStatus({ ok: false, text: d.error || "Could not send message" });
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex-1 overflow-hidden bg-gradient-to-b from-[#d8efff] via-[#eaf6ff] to-[#d6eeff]">
      {/* Top Soft Wave Accent */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 sm:h-72 overflow-hidden"
        style={{
          maskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.6) 52%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.6) 52%, rgba(0,0,0,0) 100%)",
        }}
      >
        <div
          className="h-full w-full bg-cover bg-top opacity-45 blur-[1.5px] scale-[1.02]"
          style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
        />
      </div>

      {/* Delicate Top-Right Fresh Leaves Accent */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 140"
        className="pointer-events-none hidden sm:block absolute right-0 top-0 w-44 md:w-56 text-[#64a81a]/75"
      >
        <path
          fill="currentColor"
          d="M170,0 C150,24 140,42 152,58 C170,48 184,26 196,0 Z"
          opacity="0.7"
        />
        <path
          fill="#84cc16"
          d="M214,0 C186,28 168,62 184,84 C206,68 220,38 220,0 Z"
          opacity="0.85"
        />
        <path
          fill="#4d7c0f"
          d="M142,0 C134,18 130,30 138,40 C152,32 162,16 168,0 Z"
          opacity="0.55"
        />
      </svg>

      {/* Bottom Flowing Water Waves */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-24 sm:h-32"
      >
        <path
          fill="#bfe4ff"
          fillOpacity="0.65"
          d="M0,96 C260,150 520,36 860,84 C1120,120 1300,56 1440,76 L1440,160 L0,160 Z"
        />
        <path
          fill="#9cd3ff"
          fillOpacity="0.55"
          d="M0,122 C320,62 660,152 1040,104 C1240,80 1350,112 1440,98 L1440,160 L0,160 Z"
        />
      </svg>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12 w-full space-y-8 sm:space-y-10">
        {/* Centered Header + Droplet Divider */}
        <div className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl lg:text-[40px] font-extrabold tracking-tight text-foreground">
            Contact Us &amp; <span className="text-primary">Service Desk</span>
          </h1>
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1.5px] w-20 sm:w-28 bg-gradient-to-r from-transparent to-sky-500/80" />
            <Droplet className="size-5 text-sky-500 fill-sky-100" />
            <span className="h-[1.5px] w-20 sm:w-28 bg-gradient-to-l from-transparent to-sky-500/80" />
          </div>
          <p className="text-xs sm:text-sm text-foreground/75 max-w-2xl mx-auto">
            Reach us for TDS water consultation, bulk commercial RO quotes, installation, or warranty support.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Form Card */}
          <div className="lg:col-span-7 rounded-2xl bg-white/95 backdrop-blur-xs border border-sky-200/70 shadow-[0_14px_34px_-12px_rgba(14,165,233,0.28)] p-6 sm:p-8">
            <h2 className="flex items-center gap-2.5 text-lg sm:text-xl font-extrabold text-foreground mb-5">
              <span className="h-5 w-[3px] rounded-full bg-primary shrink-0" />
              <span>Send Us a Message</span>
            </h2>
            <form onSubmit={submit} className="space-y-4">
              {status && (
                <div
                  className={`rounded-xl p-3 text-sm font-semibold ${
                    status.ok ? "bg-emerald-50 text-success" : "bg-destructive/10 text-destructive"
                  }`}
                >
                  {status.text}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground/90">Your Name</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-primary/70" />
                    <Input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-10 rounded-full bg-[#f8fbff] border-sky-200/90 pl-10 pr-4 text-sm focus-visible:ring-primary/20"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground/90">Phone / WhatsApp</Label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-primary/70" />
                    <Input
                      required
                      type="tel"
                      inputMode="tel"
                      pattern={PHONE_HTML_PATTERN}
                      title={PHONE_VALIDATION_MESSAGE}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-10 rounded-full bg-[#f8fbff] border-sky-200/90 pl-10 pr-4 text-sm focus-visible:ring-primary/20"
                    />
                  </div>
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label className="text-xs font-semibold text-foreground/90">Subject</Label>
                  <div className="relative">
                    <Tag className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-primary/70" />
                    <Input
                      required
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="e.g. Purifier recommendation or AMC"
                      className="h-10 rounded-full bg-[#f8fbff] border-sky-200/90 pl-10 pr-4 text-sm focus-visible:ring-primary/20"
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground/90">Message</Label>
                <div className="relative">
                  <MessageSquare className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-primary/70" />
                  <Textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="rounded-2xl bg-[#f8fbff] border-sky-200/90 pl-10 pt-3 pr-4 text-sm focus-visible:ring-primary/20"
                  />
                </div>
              </div>
              <Button
                type="submit"
                disabled={loading}
                className="rounded-full bg-primary hover:bg-primary-hover px-6 h-10 gap-2 text-sm font-bold shadow-sm"
              >
                <Send className="size-4" />
                {loading ? "Sending..." : "Submit Inquiry"}
              </Button>
            </form>
          </div>

          {/* Right Info + Map Cards */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl bg-white/95 backdrop-blur-xs border border-sky-200/70 shadow-[0_14px_34px_-12px_rgba(14,165,233,0.28)] p-6 space-y-4 text-sm">
              <h2 className="flex items-center gap-2.5 text-lg font-extrabold text-foreground">
                <span className="h-5 w-[3px] rounded-full bg-primary shrink-0" />
                <span>{companyDisplayName}</span>
              </h2>
              <p className="flex items-start gap-2.5 text-foreground/80 leading-relaxed">
                <MapPin className="size-4 text-primary shrink-0 mt-1" />
                <span>
                  {company.address ||
                    "15A, Shasthir Nagar Main Road, Near Kakkan Bridge, Adambakkam, Chennai, Tamil Nadu - 600088"}
                </span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="size-4 text-primary shrink-0" />
                <a
                  href={`tel:${company.phonePrimary || "+917810002366"}`}
                  className="font-bold text-foreground hover:text-primary hover:underline transition-colors"
                >
                  {company.phonePrimary || "+91-7810002366"}
                </a>
              </p>
              <a
                href={`https://wa.me/${company.whatsapp || "917810002366"}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full rounded-full bg-success hover:bg-[#258220] text-white font-bold py-2.5 text-sm shadow-sm transition-colors"
              >
                <MessageCircle className="size-4" />
                Chat on WhatsApp
              </a>
            </div>

            <div className="rounded-2xl bg-white/95 p-1.5 border border-sky-200/70 shadow-[0_14px_34px_-12px_rgba(14,165,233,0.28)]">
              <div className="rounded-xl overflow-hidden h-52 sm:h-56">
                <iframe
                  title="Aqua Care Hi-Tech System Chennai Location"
                  src="https://www.openstreetmap.org/export/embed.html?bbox=80.195%2C12.980%2C80.220%2C13.000&layer=mapnik"
                  className="h-full w-full border-0"
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
