"use client";

import * as React from "react";
import { Download, IndianRupee, Save } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { SearchableSelect } from "@/components/searchable-select";
import { downloadCsvFile, toCsv } from "@/lib/csv";

type PriceProduct = {
  id: string;
  sku: string;
  name: string;
  mrp: number;
  sellingPrice: number;
  costPrice: number;
  taxPercent: number;
  brand: { id: string; name: string };
  category: { id: string; name: string };
};

type PriceLog = {
  id: string;
  oldMrp: number;
  newMrp: number;
  oldSellingPrice: number;
  newSellingPrice: number;
  reason: string | null;
  createdAt: string;
  product: { name: string; sku: string };
  changedBy: { name: string } | null;
};

export function PricingManager({
  initialProducts,
  initialHistory,
  brands,
  categories,
}: {
  initialProducts: PriceProduct[];
  initialHistory: PriceLog[];
  brands: Array<{ id: string; name: string }>;
  categories: Array<{ id: string; name: string }>;
}) {
  const [products, setProducts] = React.useState(initialProducts);
  const [history, setHistory] = React.useState(initialHistory);
  const [search, setSearch] = React.useState("");
  const [edits, setEdits] = React.useState<
    Record<string, { mrp: string; sellingPrice: string; costPrice: string }>
  >({});

  const [bulkScope, setBulkScope] = React.useState<"ALL" | "BRAND" | "CATEGORY">("BRAND");
  const [bulkTarget, setBulkTarget] = React.useState(brands[0]?.id || "");
  const [bulkType, setBulkType] = React.useState<"PERCENT" | "FLAT">("PERCENT");
  const [bulkValue, setBulkValue] = React.useState("-5");
  const [bulkReason, setBulkReason] = React.useState("Seasonal pricing revision");
  const [bulkMessage, setBulkMessage] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = React.useState(false);

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  );

  async function refresh() {
    const res = await fetch("/api/pricing");
    const data = await res.json();
    if (data.products) {
      setProducts(
        data.products.map((p: Record<string, unknown>) => ({
          ...p,
          mrp: Number(p.mrp),
          sellingPrice: Number(p.sellingPrice),
          costPrice: Number(p.costPrice),
          taxPercent: Number(p.taxPercent),
        }))
      );
      setHistory(
        (data.history || []).map((h: Record<string, unknown>) => ({
          ...h,
          oldMrp: Number(h.oldMrp),
          newMrp: Number(h.newMrp),
          oldSellingPrice: Number(h.oldSellingPrice),
          newSellingPrice: Number(h.newSellingPrice),
        }))
      );
    }
  }

  async function saveSingle(p: PriceProduct) {
    const row = edits[p.id];
    if (!row) return;
    setBusy(true);
    try {
      const res = await fetch("/api/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "single",
          productId: p.id,
          mrp: Number(row.mrp),
          sellingPrice: Number(row.sellingPrice),
          costPrice: Number(row.costPrice),
          reason: "Central pricing console update",
        }),
      });
      if (res.ok) {
        await refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function applyBulk(e: React.FormEvent) {
    e.preventDefault();
    setBulkMessage(null);
    setBusy(true);
    try {
      const res = await fetch("/api/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "bulk",
          scope: bulkScope,
          targetId: bulkScope === "ALL" ? undefined : bulkTarget,
          type: bulkType,
          value: Number(bulkValue),
          reason: bulkReason,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setBulkMessage({ type: "err", text: data?.error || "Failed to apply bulk update" });
        return;
      }
      setEdits({});
      await refresh();
      setBulkMessage({
        type: "ok",
        text: `Updated pricing for ${data?.updatedCount ?? 0} product(s).`,
      });
    } catch {
      setBulkMessage({ type: "err", text: "Network error while applying bulk update" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Central Pricing Console</h1>
          <p className="text-sm text-muted-foreground">
            Manage MRP, selling price, cost, margin %, bulk price revisions & price history.
          </p>
        </div>
        <Button
          variant="outline"
          className="gap-1.5"
          onClick={() =>
            downloadCsvFile(
              "aquacare-pricing.csv",
              toCsv(
                ["SKU", "Product", "Brand", "MRP", "Selling Price", "Cost", "Margin %"],
                filtered.map((p) => {
                  const margin =
                    p.sellingPrice > 0
                      ? (((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100).toFixed(1)
                      : "0";
                  return [p.sku, p.name, p.brand.name, p.mrp, p.sellingPrice, p.costPrice, margin];
                })
              )
            )
          }
        >
          <Download className="size-4" />
          Export Pricing CSV
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <IndianRupee className="size-4 text-primary" />
            Bulk Price Update
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={applyBulk} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div className="space-y-1">
              <Label>Scope</Label>
              <SearchableSelect
                options={[
                  { value: "BRAND", label: "By Brand" },
                  { value: "CATEGORY", label: "By Category" },
                  { value: "ALL", label: "All Products" },
                ]}
                value={bulkScope}
                onChange={(val) => {
                  const s = val as "ALL" | "BRAND" | "CATEGORY";
                  setBulkScope(s);
                  if (s === "BRAND") setBulkTarget(brands[0]?.id || "");
                  if (s === "CATEGORY") setBulkTarget(categories[0]?.id || "");
                }}
                placeholder="Select scope"
                searchable={false}
              />
            </div>
            {bulkScope !== "ALL" && (
              <div className="space-y-1">
                <Label>{bulkScope === "BRAND" ? "Brand" : "Category"}</Label>
                <SearchableSelect
                  options={(bulkScope === "BRAND" ? brands : categories).map((t) => ({
                    value: t.id,
                    label: t.name,
                  }))}
                  value={bulkTarget}
                  onChange={setBulkTarget}
                  placeholder={bulkScope === "BRAND" ? "Select brand" : "Select category"}
                  searchPlaceholder="Search brand..."
                  emptyLabel="No matching brands"
                  searchable={bulkScope === "BRAND"}
                />
              </div>
            )}
            <div className="space-y-1">
              <Label>Adjustment</Label>
              <SearchableSelect
                options={[
                  { value: "PERCENT", label: "Percent (%)" },
                  { value: "FLAT", label: "Flat (₹)" },
                ]}
                value={bulkType}
                onChange={(val) => setBulkType(val as "PERCENT" | "FLAT")}
                placeholder="Select adjustment"
                searchable={false}
              />
            </div>
            <div className="space-y-1">
              <Label>Delta (+/-)</Label>
              <Input
                type="number"
                value={bulkValue}
                onChange={(e) => setBulkValue(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Input required value={bulkReason} onChange={(e) => setBulkReason(e.target.value)} />
            </div>
            <div>
              <Button type="submit" disabled={busy} className="w-full">
                {busy ? "Applying..." : "Apply Bulk Update"}
              </Button>
            </div>
          </form>
          {bulkMessage && (
            <p
              className={`text-xs ${
                bulkMessage.type === "err" ? "text-destructive" : "text-emerald-600"
              }`}
            >
              {bulkMessage.text}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-4 space-y-4">
          <Input
            placeholder="Filter by SKU or product name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-2">SKU / Product</th>
                  <th className="py-3 px-2">MRP (₹)</th>
                  <th className="py-3 px-2">Selling (₹)</th>
                  <th className="py-3 px-2">Cost (₹)</th>
                  <th className="py-3 px-2">Margin %</th>
                  <th className="py-3 px-2 text-right">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((p) => {
                  const val = edits[p.id] || {
                    mrp: String(p.mrp),
                    sellingPrice: String(p.sellingPrice),
                    costPrice: String(p.costPrice),
                  };
                  const sp = Number(val.sellingPrice) || 0;
                  const cp = Number(val.costPrice) || 0;
                  const margin = sp > 0 ? (((sp - cp) / sp) * 100).toFixed(1) : "0.0";
                  return (
                    <tr key={p.id}>
                      <td className="py-2.5 px-2">
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-xs font-mono text-muted-foreground">
                          {p.sku} · {p.brand.name}
                        </p>
                      </td>
                      <td className="py-2.5 px-2 w-28">
                        <Input
                          type="number"
                          value={val.mrp}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [p.id]: { ...val, mrp: e.target.value },
                            }))
                          }
                        />
                      </td>
                      <td className="py-2.5 px-2 w-28">
                        <Input
                          type="number"
                          value={val.sellingPrice}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [p.id]: { ...val, sellingPrice: e.target.value },
                            }))
                          }
                        />
                      </td>
                      <td className="py-2.5 px-2 w-28">
                        <Input
                          type="number"
                          value={val.costPrice}
                          onChange={(e) =>
                            setEdits((prev) => ({
                              ...prev,
                              [p.id]: { ...val, costPrice: e.target.value },
                            }))
                          }
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <Badge variant={Number(margin) >= 15 ? "success" : "warning"}>
                          {margin}%
                        </Badge>
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!edits[p.id] || busy}
                          onClick={() => saveSingle(p)}
                          className="gap-1"
                        >
                          <Save className="size-3.5" />
                          Save
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Price History Log</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No price changes logged yet.</p>
          ) : (
            history.slice(0, 15).map((h) => (
              <div key={h.id} className="flex flex-wrap items-center justify-between rounded-xl border border-border p-3 text-xs">
                <div>
                  <span className="font-semibold">{h.product.name}</span>{" "}
                  <span className="font-mono text-muted-foreground">({h.product.sku})</span>
                  <p className="text-muted-foreground">{h.reason}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">
                    {formatINR(h.oldSellingPrice)} → {formatINR(h.newSellingPrice)}
                  </p>
                  <p className="text-muted-foreground">
                    {h.changedBy?.name || "Admin"} · {new Date(h.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
