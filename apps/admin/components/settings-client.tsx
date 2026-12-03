"use client";

import * as React from "react";
import { Save } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";

export function SettingsClient({
  company: initCompany,
  commerce: initCommerce,
  r2Configured,
}: {
  company: Record<string, string>;
  commerce: Record<string, number | string>;
  r2Configured: boolean;
}) {
  const [company, setCompany] = React.useState(initCompany);
  const [commerce, setCommerce] = React.useState(initCommerce);
  const [saving, setSaving] = React.useState(false);

  async function saveKey(key: string, value: unknown) {
    setSaving(true);
    try {
      const res = await fetch("/api/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "setting", key, value }),
      });
      if (res.ok) alert(`Saved ${key} settings!`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Site Settings &amp; Integrations</h1>
          <p className="text-sm text-muted-foreground">Company info, shipping/GST rules &amp; Cloudflare R2 status.</p>
        </div>
        <Badge variant={r2Configured ? "success" : "warning"}>
          Cloudflare R2: {r2Configured ? "Connected" : "Set S3_BUCKET_NAME in .env"}
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Company &amp; Contact Details</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {["name", "brandName", "phonePrimary", "whatsapp", "email", "instagramUrl", "facebookUrl", "gstin", "address"].map((k) => (
              <div key={k} className="space-y-1">
                <Label className="capitalize text-xs">{k.replace(/([A-Z])/g, " $1")}</Label>
                <Input
                  value={company[k] || ""}
                  onChange={(e) => setCompany((prev) => ({ ...prev, [k]: e.target.value }))}
                />
              </div>
            ))}
            <Button disabled={saving} onClick={() => saveKey("company", company)} className="gap-1.5">
              <Save className="size-4" /> Save Company Info
            </Button>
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
