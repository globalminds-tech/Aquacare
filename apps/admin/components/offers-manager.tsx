"use client";

import * as React from "react";
import { BadgePercent, Plus, Ticket, Trash2 } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Select } from "@aquacare/ui/components/ui/select";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";

type OfferRow = {
  id: string;
  title: string;
  description: string | null;
  scope: "PRODUCT" | "BRAND" | "CATEGORY" | "ALL";
  targetId: string | null;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  startsAt: string;
  endsAt: string;
  isFlashSale: boolean;
  isActive: boolean;
};

type CouponRow = {
  id: string;
  code: string;
  description: string | null;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  minCartValue: number | null;
  maxDiscount: number | null;
  usedCount: number;
  usageLimit: number | null;
  endsAt: string;
  isActive: boolean;
};

export function OffersManager({
  initialOffers,
  initialCoupons,
  brands,
  categories,
  products,
}: {
  initialOffers: OfferRow[];
  initialCoupons: CouponRow[];
  brands: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
  products: Array<{ id: string; name: string; sku: string }>;
}) {
  const [offers, setOffers] = React.useState(initialOffers);
  const [coupons, setCoupons] = React.useState(initialCoupons);

  const [title, setTitle] = React.useState("");
  const [scope, setScope] = React.useState<"PRODUCT" | "BRAND" | "CATEGORY" | "ALL">("PRODUCT");
  const [targetId, setTargetId] = React.useState(products[0]?.id || "");
  const [discountType, setDiscountType] = React.useState<"PERCENT" | "FLAT">("PERCENT");
  const [discountValue, setDiscountValue] = React.useState("10");
  const [endsDays, setEndsDays] = React.useState("7");
  const [isFlashSale, setIsFlashSale] = React.useState(true);

  const [code, setCode] = React.useState("");
  const [cType, setCType] = React.useState<"PERCENT" | "FLAT">("PERCENT");
  const [cVal, setCVal] = React.useState("10");
  const [cMin, setCMin] = React.useState("5000");

  async function refresh() {
    const res = await fetch("/api/offers");
    const d = await res.json();
    if (d.offers) {
      setOffers(d.offers.map((o: Record<string, unknown>) => ({ ...o, discountValue: Number(o.discountValue) })));
      setCoupons(
        (d.coupons || []).map((c: Record<string, unknown>) => ({
          ...c,
          discountValue: Number(c.discountValue),
          minCartValue: c.minCartValue ? Number(c.minCartValue) : null,
          maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
        }))
      );
    }
  }

  async function createOffer(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date();
    const end = new Date(now.getTime() + Number(endsDays || 7) * 86400000);
    const res = await fetch("/api/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        scope,
        targetId: scope === "ALL" ? null : targetId,
        discountType,
        discountValue: Number(discountValue),
        startsAt: now.toISOString(),
        endsAt: end.toISOString(),
        isFlashSale,
      }),
    });
    if (res.ok) {
      setTitle("");
      await refresh();
    }
  }

  async function createCoupon(e: React.FormEvent) {
    e.preventDefault();
    const now = new Date();
    const end = new Date(now.getTime() + 60 * 86400000);
    const res = await fetch("/api/offers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "coupon",
        code,
        discountType: cType,
        discountValue: Number(cVal),
        minCartValue: Number(cMin) || null,
        startsAt: now.toISOString(),
        endsAt: end.toISOString(),
      }),
    });
    if (res.ok) {
      setCode("");
      await refresh();
    }
  }

  async function toggle(kind: "offer" | "coupon", id: string, current: boolean) {
    await fetch("/api/offers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, isActive: !current }),
    });
    await refresh();
  }

  async function remove(kind: "offer" | "coupon", id: string) {
    await fetch(`/api/offers?kind=${kind}&id=${id}`, { method: "DELETE" });
    await refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Offers, Flash Sales & Coupons</h1>
        <p className="text-sm text-muted-foreground">
          Offers automatically recalculate final prices on Home, Brand pages &amp; Shop.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <BadgePercent className="size-4 text-primary" />
              New Offer / Flash Sale
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createOffer} className="space-y-3">
              <Input required placeholder="Offer title (e.g. Monsoon Pure Water Sale)" value={title} onChange={(e) => setTitle(e.target.value)} />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  value={scope}
                  onChange={(e) => {
                    const s = e.target.value as "PRODUCT" | "BRAND" | "CATEGORY" | "ALL";
                    setScope(s);
                    if (s === "PRODUCT") setTargetId(products[0]?.id || "");
                    if (s === "BRAND") setTargetId(brands[0]?.id || "");
                    if (s === "CATEGORY") setTargetId(categories[0]?.id || "");
                  }}
                >
                  <option value="PRODUCT">Product-Level</option>
                  <option value="BRAND">Brand-Level</option>
                  <option value="CATEGORY">Category-Level</option>
                  <option value="ALL">Sitewide</option>
                </Select>
                {scope !== "ALL" && (
                  <Select value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                    {scope === "PRODUCT" && products.map((p) => <option key={p.id} value={p.id}>{p.sku} — {p.name}</option>)}
                    {scope === "BRAND" && brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    {scope === "CATEGORY" && categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </Select>
                )}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Select value={discountType} onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FLAT")}>
                  <option value="PERCENT">Percent (%)</option>
                  <option value="FLAT">Flat (₹)</option>
                </Select>
                <Input type="number" required value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} placeholder="Value" />
                <Input type="number" required value={endsDays} onChange={(e) => setEndsDays(e.target.value)} placeholder="Days valid" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input type="checkbox" checked={isFlashSale} onChange={(e) => setIsFlashSale(e.target.checked)} />
                  Flash Sale (Show countdown timer)
                </label>
                <Button type="submit" size="sm" className="gap-1">
                  <Plus className="size-4" /> Create Offer
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Ticket className="size-4 text-success" />
              New Promo Coupon Code
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createCoupon} className="space-y-3">
              <Input required placeholder="COUPON CODE (e.g. WATER20)" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} className="font-mono uppercase" />
              <div className="grid grid-cols-3 gap-3">
                <Select value={cType} onChange={(e) => setCType(e.target.value as "PERCENT" | "FLAT")}>
                  <option value="PERCENT">Percent (%)</option>
                  <option value="FLAT">Flat (₹)</option>
                </Select>
                <div>
                  <Label className="text-[11px]">Discount</Label>
                  <Input type="number" required value={cVal} onChange={(e) => setCVal(e.target.value)} />
                </div>
                <div>
                  <Label className="text-[11px]">Min Cart (₹)</Label>
                  <Input type="number" value={cMin} onChange={(e) => setCMin(e.target.value)} />
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <Button type="submit" size="sm" className="gap-1">
                  <Plus className="size-4" /> Create Coupon
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Active & Scheduled Offers</CardTitle></CardHeader>
          <CardContent className="space-y-2.5">
            {offers.map((o) => (
              <div key={o.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                <div>
                  <p className="font-semibold">{o.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.scope} · {o.discountType === "PERCENT" ? `${o.discountValue}%` : `₹${o.discountValue}`} off · Ends {new Date(o.endsAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => toggle("offer", o.id, o.isActive)}>
                    <Badge variant={o.isActive ? "success" : "outline"}>{o.isActive ? "Active" : "Paused"}</Badge>
                  </button>
                  <Button variant="ghost" size="icon-xs" onClick={() => remove("offer", o.id)}>
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Promo Coupons</CardTitle></CardHeader>
          <CardContent className="space-y-2.5">
            {coupons.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                <div>
                  <p className="font-mono font-bold text-primary">{c.code}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.discountType === "PERCENT" ? `${c.discountValue}%` : `₹${c.discountValue}`} off · Min ₹{c.minCartValue || 0} · Used {c.usedCount}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => toggle("coupon", c.id, c.isActive)}>
                    <Badge variant={c.isActive ? "success" : "outline"}>{c.isActive ? "Active" : "Paused"}</Badge>
                  </button>
                  <Button variant="ghost" size="icon-xs" onClick={() => remove("coupon", c.id)}>
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
