"use client";

import * as React from "react";
import { BadgePercent, Edit3, Plus, Save, Ticket, Trash2 } from "lucide-react";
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
  perUserLimit: number | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

function formatDateInput(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function OffersManager({
  serverNowMs,
  initialOffers,
  initialCoupons,
  brands,
  categories,
  products,
}: {
  serverNowMs: number;
  initialOffers: OfferRow[];
  initialCoupons: CouponRow[];
  brands: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
  products: Array<{ id: string; name: string; sku: string }>;
}) {
  const [currentNowMs, setCurrentNowMs] = React.useState(serverNowMs);
  const [offers, setOffers] = React.useState(initialOffers);
  const [coupons, setCoupons] = React.useState(initialCoupons);

  const [title, setTitle] = React.useState("");
  const [scope, setScope] = React.useState<"PRODUCT" | "BRAND" | "CATEGORY" | "ALL">("PRODUCT");
  const [targetId, setTargetId] = React.useState(products[0]?.id || "");
  const [discountType, setDiscountType] = React.useState<"PERCENT" | "FLAT">("PERCENT");
  const [discountValue, setDiscountValue] = React.useState("10");
  const [endsDays, setEndsDays] = React.useState("7");
  const [isFlashSale, setIsFlashSale] = React.useState(true);

  const [editingCouponId, setEditingCouponId] = React.useState<string | null>(null);
  const [code, setCode] = React.useState("");
  const [cDesc, setCDesc] = React.useState("");
  const [cType, setCType] = React.useState<"PERCENT" | "FLAT">("PERCENT");
  const [cVal, setCVal] = React.useState("10");
  const [cMin, setCMin] = React.useState("5000");
  const [cMaxDiscount, setCMaxDiscount] = React.useState("");
  const [cUsageLimit, setCUsageLimit] = React.useState("");
  const [cPerUserLimit, setCPerUserLimit] = React.useState("");
  const [cStartsAt, setCStartsAt] = React.useState(() => formatDateInput(new Date(serverNowMs)));
  const [cEndsAt, setCEndsAt] = React.useState(() =>
    formatDateInput(new Date(serverNowMs + 30 * 86400000))
  );
  const [cIsActive, setCIsActive] = React.useState(true);
  const [cError, setCError] = React.useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/offers");
    const d = await res.json();
    if (d.offers) {
      setCurrentNowMs(new Date().getTime());
      setOffers(d.offers.map((o: Record<string, unknown>) => ({ ...o, discountValue: Number(o.discountValue) })));
      setCoupons(
        (d.coupons || []).map((c: Record<string, unknown>) => ({
          ...c,
          discountValue: Number(c.discountValue),
          minCartValue: c.minCartValue ? Number(c.minCartValue) : null,
          maxDiscount: c.maxDiscount ? Number(c.maxDiscount) : null,
          usageLimit: c.usageLimit ? Number(c.usageLimit) : null,
          perUserLimit: c.perUserLimit ? Number(c.perUserLimit) : null,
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

  function resetCouponForm() {
    const now = new Date();
    const plus30 = new Date(now.getTime() + 30 * 86400000);
    setEditingCouponId(null);
    setCode("");
    setCDesc("");
    setCType("PERCENT");
    setCVal("10");
    setCMin("5000");
    setCMaxDiscount("");
    setCUsageLimit("");
    setCPerUserLimit("");
    setCStartsAt(formatDateInput(now));
    setCEndsAt(formatDateInput(plus30));
    setCIsActive(true);
    setCError(null);
  }

  function startEditCoupon(c: CouponRow) {
    setEditingCouponId(c.id);
    setCode(c.code);
    setCDesc(c.description || "");
    setCType(c.discountType);
    setCVal(String(c.discountValue));
    setCMin(c.minCartValue !== null ? String(c.minCartValue) : "");
    setCMaxDiscount(c.maxDiscount !== null ? String(c.maxDiscount) : "");
    setCUsageLimit(c.usageLimit !== null ? String(c.usageLimit) : "");
    setCPerUserLimit(c.perUserLimit !== null ? String(c.perUserLimit) : "");
    setCStartsAt(formatDateInput(new Date(c.startsAt)));
    setCEndsAt(formatDateInput(new Date(c.endsAt)));
    setCIsActive(c.isActive);
    setCError(null);
  }

  async function saveCoupon(e: React.FormEvent) {
    e.preventDefault();
    setCError(null);
    const startIso = new Date(`${cStartsAt}T00:00:00`).toISOString();
    const endIso = new Date(`${cEndsAt}T23:59:59.999`).toISOString();
    const res = await fetch("/api/offers", {
      method: editingCouponId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "coupon",
        ...(editingCouponId ? { id: editingCouponId } : {}),
        code,
        description: cDesc.trim() || null,
        discountType: cType,
        discountValue: Number(cVal),
        minCartValue: cMin.trim() ? Number(cMin) : null,
        maxDiscount: cMaxDiscount.trim() ? Number(cMaxDiscount) : null,
        usageLimit: cUsageLimit.trim() ? Number(cUsageLimit) : null,
        perUserLimit: cPerUserLimit.trim() ? Number(cPerUserLimit) : null,
        startsAt: startIso,
        endsAt: endIso,
        isActive: cIsActive,
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setCError(err.error || "Failed to save coupon");
      return;
    }
    resetCouponForm();
    await refresh();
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
    if (kind === "coupon" && editingCouponId === id) {
      resetCouponForm();
    }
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
              {editingCouponId ? "Edit Promo Coupon Code" : "New Promo Coupon Code"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveCoupon} className="space-y-3">
              {cError && (
                <div className="rounded-xl bg-destructive/10 p-2.5 text-xs font-medium text-destructive">
                  {cError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  required
                  placeholder="COUPON CODE (e.g. WATER20)"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  className="font-mono uppercase"
                />
                <Input
                  placeholder="Description (shown on Offers page)"
                  value={cDesc}
                  onChange={(e) => setCDesc(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-[11px]">Type</Label>
                  <Select value={cType} onChange={(e) => setCType(e.target.value as "PERCENT" | "FLAT")}>
                    <option value="PERCENT">Percent (%)</option>
                    <option value="FLAT">Flat (₹)</option>
                  </Select>
                </div>
                <div>
                  <Label className="text-[11px]">Discount</Label>
                  <Input type="number" required min="1" value={cVal} onChange={(e) => setCVal(e.target.value)} />
                </div>
                <div>
                  <Label className="text-[11px]">Min Cart (₹)</Label>
                  <Input type="number" min="0" placeholder="Optional" value={cMin} onChange={(e) => setCMin(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-[11px]">Max Discount (₹)</Label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="No cap"
                    value={cMaxDiscount}
                    onChange={(e) => setCMaxDiscount(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-[11px]">Usage Limit</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={cUsageLimit}
                    onChange={(e) => setCUsageLimit(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-[11px]">Per-User Limit</Label>
                  <Input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={cPerUserLimit}
                    onChange={(e) => setCPerUserLimit(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-[11px]">Valid From</Label>
                  <Input type="date" required value={cStartsAt} onChange={(e) => setCStartsAt(e.target.value)} />
                </div>
                <div>
                  <Label className="text-[11px]">Valid Until</Label>
                  <Input type="date" required value={cEndsAt} onChange={(e) => setCEndsAt(e.target.value)} />
                </div>
              </div>
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs font-medium">
                  <input
                    type="checkbox"
                    checked={cIsActive}
                    onChange={(e) => setCIsActive(e.target.checked)}
                  />
                  Active
                </label>
                <div className="flex gap-2">
                  {editingCouponId && (
                    <Button type="button" size="sm" variant="outline" onClick={resetCouponForm}>
                      Cancel
                    </Button>
                  )}
                  <Button type="submit" size="sm" className="gap-1">
                    {editingCouponId ? <Save className="size-4" /> : <Plus className="size-4" />}
                    {editingCouponId ? "Update Coupon" : "Create Coupon"}
                  </Button>
                </div>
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
            {coupons.map((c) => {
              const isExpired = new Date(c.endsAt).getTime() < currentNowMs;
              return (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-sm ${
                    editingCouponId === c.id ? "border-primary bg-secondary/40" : "border-border"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-mono font-bold text-primary">{c.code}</p>
                      {isExpired && <Badge variant="destructive">Expired</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {c.discountType === "PERCENT" ? `${c.discountValue}%` : `₹${c.discountValue}`} off
                      {c.maxDiscount ? ` (max ₹${c.maxDiscount})` : ""} · Min ₹{c.minCartValue || 0}
                      {" · "}Used {c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ""}
                      {c.perUserLimit ? ` · ${c.perUserLimit}/user` : ""}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Valid {new Date(c.startsAt).toLocaleDateString("en-IN")} – {new Date(c.endsAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Edit coupon"
                      onClick={() => startEditCoupon(c)}
                    >
                      <Edit3 className="size-3.5 text-primary" />
                    </Button>
                    <button type="button" onClick={() => toggle("coupon", c.id, c.isActive)}>
                      <Badge variant={c.isActive ? "success" : "outline"}>{c.isActive ? "Active" : "Paused"}</Badge>
                    </button>
                    <Button variant="ghost" size="icon-xs" onClick={() => remove("coupon", c.id)}>
                      <Trash2 className="size-3.5 text-destructive" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
