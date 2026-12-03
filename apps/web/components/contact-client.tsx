"use client";

import * as React from "react";
import { Mail, MapPin, MessageCircle, Phone, Send } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import {
  EMAIL_HTML_PATTERN,
  EMAIL_VALIDATION_MESSAGE,
  PHONE_HTML_PATTERN,
  PHONE_VALIDATION_MESSAGE,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
} from "@aquacare/ui/lib/validation";
import { Label } from "@aquacare/ui/components/ui/label";
import { Textarea } from "@aquacare/ui/components/ui/textarea";

export function ContactClient({ company }: { company: Record<string, string> }) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [status, setStatus] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);

    const normalizedEmail = normalizeEmail(email);
    const trimmedPhone = phone.trim();

    if (!isValidEmail(normalizedEmail)) {
      setStatus({ ok: false, text: EMAIL_VALIDATION_MESSAGE });
      return;
    }
    if (trimmedPhone && !isValidPhone(trimmedPhone)) {
      setStatus({ ok: false, text: PHONE_VALIDATION_MESSAGE });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email: normalizedEmail, phone: trimmedPhone, subject, message }),
      });
      const d = await res.json();
      if (res.ok) {
        setStatus({ ok: true, text: "Message received! Our water care team will reach out shortly." });
        setName("");
        setEmail("");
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Contact Us &amp; Service Desk</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Reach us for TDS water consultation, bulk commercial RO quotes, installation, or warranty support.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 aqua-card p-6 sm:p-8">
          <h2 className="text-xl font-extrabold mb-4">Send Us a Message</h2>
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
              <div className="space-y-1">
                <Label>Your Name</Label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Email</Label>
                <Input
                  required
                  type="email"
                  pattern={EMAIL_HTML_PATTERN}
                  title={EMAIL_VALIDATION_MESSAGE}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Phone / WhatsApp</Label>
                <Input
                  type="tel"
                  inputMode="tel"
                  pattern={PHONE_HTML_PATTERN}
                  title={PHONE_VALIDATION_MESSAGE}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Subject</Label>
                <Input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Purifier recommendation or AMC" />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Message</Label>
              <Textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
            </div>
            <Button type="submit" disabled={loading} className="rounded-full px-6 gap-2">
              <Send className="size-4" />
              {loading ? "Sending..." : "Submit Inquiry"}
            </Button>
          </form>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="aqua-card p-6 space-y-4 text-sm">
            <h2 className="text-lg font-extrabold">{company.name || "Aqua Care Hi-Tech Systems"}</h2>
            <p className="flex items-start gap-2.5 text-muted-foreground">
              <MapPin className="size-4 text-primary shrink-0 mt-1" />
              <span>{company.address || "15A, Shasthir Nagar Main Road, Near Kakkan Bridge, Adambakkam, Chennai, Tamil Nadu - 600088"}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Phone className="size-4 text-primary shrink-0" />
              <a href={`tel:${company.phonePrimary || "+917810002366"}`} className="font-semibold hover:underline">
                {company.phonePrimary || "+91-7810002366"}
              </a>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="size-4 text-primary shrink-0" />
              <a href={`mailto:${company.email || "aquacarehs@gmail.com"}`} className="font-semibold hover:underline">
                {company.email || "aquacarehs@gmail.com"}
              </a>
            </p>
            <a
              href={`https://wa.me/${company.whatsapp || "917810002366"}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full rounded-full bg-success hover:bg-[#258220] text-white font-bold py-2.5 text-sm transition-colors"
            >
              <MessageCircle className="size-4" />
              Chat on WhatsApp
            </a>
          </div>

          <div className="aqua-card overflow-hidden h-56">
            <iframe
              title="Aqua Care Hi-Tech Systems Chennai Location"
              src="https://www.openstreetmap.org/export/embed.html?bbox=80.195%2C12.980%2C80.220%2C13.000&layer=mapnik"
              className="h-full w-full border-0"
              loading="lazy"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
