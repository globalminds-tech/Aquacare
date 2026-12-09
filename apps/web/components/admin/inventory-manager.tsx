"use client";

import * as React from "react";
import { AlertTriangle, Download, PackagePlus, Search } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { SearchableSelect } from "@/components/admin/searchable-select";
import { downloadCsvFile, toCsv } from "@/lib/csv";

type InvItem = {
  id: string;
  openingStock: number;
  currentStock: number;
  reservedStock: number;
  unitsSold: number;
  unitsReturned: number;
  reorderLevel: number;
  product: {
    id: string;
    name: string;
    sku: string;
    costPrice: number;
    sellingPrice: number;
    brand: { name: string };
    category: { name: string };
  };
  supplier: { id: string; name: string } | null;
};

type MovementRow = {
  id: string;
  type: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string | null;
  createdAt: string;
  inventoryItem: { product: { name: string; sku: string } };
  createdBy: { name: string } | null;
};

export function InventoryManager({
  initialItems,
  initialMovements,
  initialFilter = "all",
}: {
  initialItems: InvItem[];
  initialMovements: MovementRow[];
  initialFilter?: string;
}) {
  const [items, setItems] = React.useState(initialItems);
  const [movements, setMovements] = React.useState(initialMovements);
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState(initialFilter);

  const [selectedId, setSelectedId] = React.useState(initialItems[0]?.id || "");
  const [moveType, setMoveType] = React.useState("INWARD");
  const [qty, setQty] = React.useState("10");
  const [reason, setReason] = React.useState("Supplier stock inward");
  const [reorderLevel, setReorderLevel] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const filtered = items.filter((item) => {
    const avail = item.currentStock - item.reservedStock;
    const matchText =
      item.product.name.toLowerCase().includes(search.toLowerCase()) ||
      item.product.sku.toLowerCase().includes(search.toLowerCase());
    if (!matchText) return false;
    if (filter === "low") return avail > 0 && avail <= item.reorderLevel;
    if (filter === "out") return avail <= 0;
    return true;
  });

  const totalUnits = items.reduce((s, i) => s + i.currentStock, 0);
  const totalSold = items.reduce((s, i) => s + i.unitsSold, 0);
  const stockValuationCost = items.reduce(
    (s, i) => s + i.currentStock * i.product.costPrice,
    0
  );
  const stockValuationRetail = items.reduce(
    (s, i) => s + i.currentStock * i.product.sellingPrice,
    0
  );

  async function submitMovement(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId) return;
    setSaving(true);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventoryItemId: selectedId,
          type: moveType,
          quantity: Number(qty),
          reason,
          ...(reorderLevel ? { reorderLevel: Number(reorderLevel) } : {}),
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        alert(err.error || "Failed to update stock");
        return;
      }
      const listRes = await fetch("/api/inventory");
      const listData = await listRes.json();
      if (listData.items) {
        setItems(
          listData.items.map((i: Record<string, unknown> & { product: Record<string, unknown> }) => ({
            ...i,
            product: {
              ...i.product,
              costPrice: Number(i.product.costPrice),
              sellingPrice: Number(i.product.sellingPrice),
            },
          }))
        );
        setMovements(listData.movements || []);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Inventory & Stock Ledger</h1>
          <p className="text-sm text-muted-foreground">
            Track opening, current, reserved, available & sold stock with full inward/adjustment audit trail.
          </p>
        </div>
        <Button
          variant="outline"
          className="gap-1.5"
          onClick={() =>
            downloadCsvFile(
              "aquacare-inventory-valuation.csv",
              toCsv(
                ["SKU", "Product", "Opening", "Current", "Reserved", "Available", "Sold", "Returned", "Cost Valuation"],
                filtered.map((i) => [
                  i.product.sku,
                  i.product.name,
                  i.openingStock,
                  i.currentStock,
                  i.reservedStock,
                  i.currentStock - i.reservedStock,
                  i.unitsSold,
                  i.unitsReturned,
                  i.currentStock * i.product.costPrice,
                ])
              )
            )
          }
        >
          <Download className="size-4" />
          Export Valuation CSV
        </Button>
      </div>

      {/* Valuation & Sold vs Remaining Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Stock Valuation (Cost)</p>
            <p className="text-2xl font-bold mt-1">{formatINR(stockValuationCost)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Retail Value on Hand</p>
            <p className="text-2xl font-bold mt-1 text-primary">{formatINR(stockValuationRetail)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Remaining vs Sold Units</p>
            <p className="text-2xl font-bold mt-1">
              {totalUnits} <span className="text-sm font-normal text-muted-foreground">in stock</span> /{" "}
              <span className="text-success">{totalSold} sold</span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Low / Out-of-Stock Alerts</p>
            <p className="text-2xl font-bold mt-1 text-destructive">
              {items.filter((i) => i.currentStock - i.reservedStock <= i.reorderLevel).length} SKUs
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Inward / Adjustment Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <PackagePlus className="size-4 text-primary" />
            Stock Inward / Manual Adjustment Form
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submitMovement} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
            <div className="space-y-1 lg:col-span-2">
              <Label>Product SKU</Label>
              <SearchableSelect
                options={items.map((i) => ({
                  value: i.id,
                  label: `${i.product.sku} — ${i.product.name} (Avail: ${i.currentStock - i.reservedStock})`,
                }))}
                value={selectedId}
                onChange={setSelectedId}
                placeholder="Select product SKU"
                searchPlaceholder="Search SKU or product..."
                emptyLabel="No matching SKUs"
              />
            </div>
            <div className="space-y-1">
              <Label>Movement Type</Label>
              <SearchableSelect
                options={[
                  { value: "INWARD", label: "Purchase / Inward (+)" },
                  { value: "ADJUSTMENT", label: "Manual Adjustment (+/-)" },
                  { value: "DAMAGE", label: "Damage / Write-off (-)" },
                  { value: "RETURN", label: "Customer Return (+)" },
                ]}
                value={moveType}
                onChange={setMoveType}
                placeholder="Select movement type"
                searchable={false}
              />
            </div>
            <div className="space-y-1">
              <Label>Quantity</Label>
              <Input type="number" required value={qty} onChange={(e) => setQty(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Reorder Level (Opt)</Label>
              <Input
                type="number"
                placeholder="e.g. 5"
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Reason</Label>
              <Input required value={reason} onChange={(e) => setReason(e.target.value)} />
            </div>
            <div className="lg:col-span-6 flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? "Recording..." : "Record Stock Movement"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Stock Table */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search SKU or purifier..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <div className="flex gap-2">
              {[
                { key: "all", label: "All SKUs" },
                { key: "low", label: "Low Stock" },
                { key: "out", label: "Out of Stock" },
              ].map((t) => (
                <Button
                  key={t.key}
                  size="sm"
                  variant={filter === t.key ? "default" : "outline"}
                  onClick={() => setFilter(t.key)}
                >
                  {t.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-2">SKU / Product</th>
                  <th className="py-3 px-2">Open</th>
                  <th className="py-3 px-2">Current</th>
                  <th className="py-3 px-2">Reserved</th>
                  <th className="py-3 px-2">Available</th>
                  <th className="py-3 px-2">Sold / Ret</th>
                  <th className="py-3 px-2">Valuation</th>
                  <th className="py-3 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((i) => {
                  const avail = i.currentStock - i.reservedStock;
                  return (
                    <tr key={i.id}>
                      <td className="py-2.5 px-2">
                        <p className="font-semibold">{i.product.name}</p>
                        <p className="text-xs font-mono text-muted-foreground">
                          {i.product.sku} · {i.product.brand.name}
                        </p>
                      </td>
                      <td className="py-2.5 px-2">{i.openingStock}</td>
                      <td className="py-2.5 px-2 font-semibold">{i.currentStock}</td>
                      <td className="py-2.5 px-2">{i.reservedStock}</td>
                      <td className="py-2.5 px-2 font-bold text-primary">{avail}</td>
                      <td className="py-2.5 px-2 text-xs">
                        {i.unitsSold} / {i.unitsReturned}
                      </td>
                      <td className="py-2.5 px-2">{formatINR(i.currentStock * i.product.costPrice)}</td>
                      <td className="py-2.5 px-2">
                        {avail <= 0 ? (
                          <Badge variant="destructive">Out of Stock</Badge>
                        ) : avail <= i.reorderLevel ? (
                          <Badge variant="warning" className="gap-1">
                            <AlertTriangle className="size-3" /> Low ({avail})
                          </Badge>
                        ) : (
                          <Badge variant="success">Healthy</Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Stock Ledger */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Stock Movement Ledger</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-left uppercase text-muted-foreground">
                <th className="py-2 px-2">Date</th>
                <th className="py-2 px-2">Product</th>
                <th className="py-2 px-2">Type</th>
                <th className="py-2 px-2">Qty</th>
                <th className="py-2 px-2">Stock Before → After</th>
                <th className="py-2 px-2">Reason</th>
                <th className="py-2 px-2">By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {movements.slice(0, 25).map((m) => (
                <tr key={m.id}>
                  <td className="py-2 px-2">{new Date(m.createdAt).toLocaleString("en-IN")}</td>
                  <td className="py-2 px-2 font-medium">
                    {m.inventoryItem.product.name} ({m.inventoryItem.product.sku})
                  </td>
                  <td className="py-2 px-2">
                    <Badge variant="aqua">{m.type}</Badge>
                  </td>
                  <td className="py-2 px-2 font-mono font-bold">{m.quantity}</td>
                  <td className="py-2 px-2 font-mono">
                    {m.previousStock} → {m.newStock}
                  </td>
                  <td className="py-2 px-2 text-muted-foreground">{m.reason || "—"}</td>
                  <td className="py-2 px-2">{m.createdBy?.name || "System"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
