"use client";

import * as React from "react";
import { Save } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";

import {
  EMAIL_HTML_PATTERN,
  EMAIL_VALIDATION_MESSAGE,
  PHONE_HTML_PATTERN,
  PHONE_VALIDATION_MESSAGE,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
} from "@aquacare/ui/lib/validation";

export function SettingsClient({
  company: initCompany,
  commerce: initCommerce,
}: {
  company: Record<string, string>;
  commerce: Record<string, number | string>;
}) {
  const [company, setCompany] = React.useState(initCompany);
  const [commerce, setCommerce] = React.useState(initCommerce);
  const [saving, setSaving] = React.useState(false);
  const [status, setStatus] = React.useState<{ ok: boolean; text: string } | null>(null);

  async function saveKey(key: string, value: unknown) {
    setStatus(null);
    let payload = value;

    if (key === "company") {
      const normalized = { ...company };
      const trimmedEmail = normalizeEmail(normalized.email || "");
      const trimmedPhonePrimary = (normalized.phonePrimary || "").trim();
      const trimmedWhatsapp = (normalized.whatsapp || "").trim();

      if (trimmedEmail && !isValidEmail(trimmedEmail)) {
        setStatus({ ok: false, text: EMAIL_VALIDATION_MESSAGE });
        return;
      }
      if (trimmedPhonePrimary && !isValidPhone(trimmedPhonePrimary)) {
        setStatus({ ok: false, text: `Primary Phone: ${PHONE_VALIDATION_MESSAGE}` });
        return;
      }
      if (trimmedWhatsapp && !isValidPhone(trimmedWhatsapp)) {
        setStatus({ ok: false, text: `WhatsApp: ${PHONE_VALIDATION_MESSAGE}` });
        return;
      }

      normalized.email = trimmedEmail;
      normalized.phonePrimary = trimmedPhonePrimary;
      normalized.whatsapp = trimmedWhatsapp;
      payload = normalized;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "setting", key, value: payload }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus({ ok: false, text: data.error || `Failed to save ${key} settings` });
        return;
      }
      setStatus({ ok: true, text: `Saved ${key} settings!` });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Site Settings &amp; Integrations</h1>
        <p className="text-sm text-muted-foreground">Company info &amp; shipping/GST rules.</p>
      </div>

      {status && (
        <div
          className={`rounded-lg px-4 py-2.5 text-sm border ${
            status.ok
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-700 border-red-200"
          }`}
        >
          {status.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Company &amp; Contact Details</CardTitle></CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void saveKey("company", company);
              }}
              className="space-y-3"
            >
              {["name", "brandName", "phonePrimary", "whatsapp", "email", "instagramUrl", "facebookUrl", "gstin", "address"].map((k) => {
                const isEmailField = k === "email";
                const isPhoneField = k === "phonePrimary" || k === "whatsapp";
                return (
                  <div key={k} className="space-y-1">
                    <Label className="capitalize text-xs">{k.replace(/([A-Z])/g, " $1")}</Label>
                    <Input
                      type={isEmailField ? "email" : isPhoneField ? "tel" : "text"}
                      inputMode={isPhoneField ? "tel" : undefined}
                      pattern={
                        isEmailField
                          ? EMAIL_HTML_PATTERN
                          : isPhoneField
                            ? PHONE_HTML_PATTERN
                            : undefined
                      }
                      title={
                        isEmailField
                          ? EMAIL_VALIDATION_MESSAGE
                          : isPhoneField
                            ? PHONE_VALIDATION_MESSAGE
                            : undefined
                      }
                      value={company[k] || ""}
                      onChange={(e) => setCompany((prev) => ({ ...prev, [k]: e.target.value }))}
                    />
                  </div>
                );
              })}
              <Button type="submit" disabled={saving} className="gap-1.5">
                <Save className="size-4" /> Save Company Info
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="self-start">
          <CardHeader><CardTitle className="text-base">Tax &amp; Shipping Rules (INR)</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Free Shipping Above (₹)</Label>
                <Input
                  type="number"
                  value={commerce.freeShippingThreshold || 999}
                  onChange={(e) =>
                    setCommerce((p) => ({ ...p, freeShippingThreshold: Number(e.target.value) }))
                  }
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Standard Shipping Fee (₹)</Label>
                <Input
                  type="number"
                  value={commerce.standardShippingFee || 99}
                  onChange={(e) =>
                    setCommerce((p) => ({ ...p, standardShippingFee: Number(e.target.value) }))
                  }
                />
              </div>
            </div>
            <Button disabled={saving} onClick={() => saveKey("commerce", commerce)} className="gap-1.5">
              <Save className="size-4" /> Save Commerce Rules
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
