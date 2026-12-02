"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Download, Plus, Search, Trash2, Edit3 } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Textarea } from "@aquacare/ui/components/ui/textarea";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { ImageUploader } from "@/components/image-uploader";
import { downloadCsvFile, toCsv } from "@/lib/csv";

type BrandItem = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  bannerUrl: string | null;
  description: string | null;
  displayOrder: number;
  showInTopBrands: boolean;
  isActive: boolean;
  _count: { products: number };
};

export function BrandsManager({ initialBrands }: { initialBrands: BrandItem[] }) {
  const router = useRouter();
  const [brands, setBrands] = React.useState(initialBrands);
  const [query, setQuery] = React.useState("");
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [formOpen, setFormOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [logoUrl, setLogoUrl] = React.useState("");
  const [bannerUrl, setBannerUrl] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [displayOrder, setDisplayOrder] = React.useState("0");
  const [showInTopBrands, setShowInTopBrands] = React.useState(true);
  const [isActive, setIsActive] = React.useState(true);

  const filtered = brands.filter(
    (b) =>
      b.name.toLowerCase().includes(query.toLowerCase()) ||
      b.slug.toLowerCase().includes(query.toLowerCase())
  );

  function openNew() {
    setEditingId(null);
    setName("");
    setSlug("");
    setLogoUrl("");
    setBannerUrl("");
    setDescription("");
    setDisplayOrder(String(brands.length + 1));
    setShowInTopBrands(true);
    setIsActive(true);
    setError(null);
    setFormOpen(true);
  }

  function openEdit(b: BrandItem) {
    setEditingId(b.id);
    setName(b.name);
    setSlug(b.slug);
    setLogoUrl(b.logoUrl || "");
    setBannerUrl(b.bannerUrl || "");
    setDescription(b.description || "");
    setDisplayOrder(String(b.displayOrder));
    setShowInTopBrands(b.showInTopBrands);
    setIsActive(b.isActive);
    setError(null);
    setFormOpen(true);
  }

  async function saveBrand(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        logoUrl: logoUrl || null,
        bannerUrl: bannerUrl || null,
        description: description || null,
        displayOrder: Number(displayOrder) || 0,
        showInTopBrands,
        isActive,
      };
      const res = await fetch(editingId ? `/api/brands/${editingId}` : "/api/brands", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save brand");
        return;
      }
      setFormOpen(false);
      const listRes = await fetch("/api/brands");
      const listData = await listRes.json();
      if (listData.brands) setBrands(listData.brands);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function toggleFlag(b: BrandItem, key: "showInTopBrands" | "isActive") {
    const res = await fetch(`/api/brands/${b.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [key]: !b[key] }),
    });
    if (res.ok) {
      setBrands((prev) =>
        prev.map((item) => (item.id === b.id ? { ...item, [key]: !b[key] } : item))
      );
    }
  }

  async function removeBrand(b: BrandItem) {
    if (!confirm(`Delete brand "${b.name}"?`)) return;
    const res = await fetch(`/api/brands/${b.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || "Cannot delete brand");
      return;
    }
    setBrands((prev) => prev.filter((item) => item.id !== b.id));
  }

  function exportCsv() {
    const csv = toCsv(
      ["ID", "Name", "Slug", "Order", "Top Brand", "Active", "Products"],
      filtered.map((b) => [
        b.id,
        b.name,
        b.slug,
        b.displayOrder,
        b.showInTopBrands,
        b.isActive,
        b._count.products,
      ])
    );
    downloadCsvFile("aquacare-brands.csv", csv);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Brands Management</h1>
          <p className="text-sm text-muted-foreground">
            Manage authorized purifier brands, Top Brands homepage strip & ordering.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportCsv} className="gap-1.5">
            <Download className="size-4" />
            Export CSV
          </Button>
          <Button onClick={openNew} className="gap-1.5">
            <Plus className="size-4" />
            Add Brand
          </Button>
        </div>
      </div>

      {formOpen && (
        <Card>
          <CardHeader>
            <CardTitle>{editingId ? "Edit Brand" : "New Brand"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveBrand} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {error && (
                <div className="md:col-span-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                  {error}
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Brand Name</Label>
                <Input
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editingId) {
                      setSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/(^-|-$)/g, "")
                      );
                    }
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Slug</Label>
                <Input required value={slug} onChange={(e) => setSlug(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Brand Logo</Label>
                <ImageUploader value={logoUrl} onChange={setLogoUrl} folder="brands" />
              </div>
              <div className="space-y-1.5">
                <Label>Brand Page Banner (Optional)</Label>
                <ImageUploader value={bannerUrl} onChange={setBannerUrl} folder="brands" />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label>Description</Label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Display Order</Label>
                <Input
                  type="number"
                  value={displayOrder}
                  onChange={(e) => setDisplayOrder(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-6 pt-6">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={showInTopBrands}
                    onChange={(e) => setShowInTopBrands(e.target.checked)}
                  />
                  Show in Top Brands strip
                </label>
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  Active
                </label>
              </div>
              <div className="md:col-span-2 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Brand"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search brands..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-2">Brand</th>
                  <th className="py-3 px-2">Slug</th>
                  <th className="py-3 px-2">Products</th>
                  <th className="py-3 px-2">Order</th>
                  <th className="py-3 px-2">Top Brands</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-secondary/30">
                    <td className="py-3 px-2 font-semibold flex items-center gap-2.5">
                      {b.logoUrl && (
                        <div className="h-9 w-16 rounded-lg overflow-hidden shrink-0">
                          <img
                            src={b.logoUrl}
                            alt={b.name}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      )}
                      <span>{b.name}</span>
                    </td>
                    <td className="py-3 px-2 font-mono text-xs text-muted-foreground">{b.slug}</td>
                    <td className="py-3 px-2">
                      <Badge variant="secondary">{b._count.products}</Badge>
                    </td>
                    <td className="py-3 px-2">{b.displayOrder}</td>
                    <td className="py-3 px-2">
                      <button
                        type="button"
                        onClick={() => toggleFlag(b, "showInTopBrands")}
                        className="cursor-pointer"
                      >
                        <Badge variant={b.showInTopBrands ? "aqua" : "outline"}>
                          {b.showInTopBrands ? "Top Brand" : "Hidden"}
                        </Badge>
                      </button>
                    </td>
                    <td className="py-3 px-2">
                      <button
                        type="button"
                        onClick={() => toggleFlag(b, "isActive")}
                        className="cursor-pointer"
                      >
                        <Badge variant={b.isActive ? "success" : "destructive"}>
                          {b.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </button>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <div className="inline-flex gap-1">
                        <Button variant="ghost" size="icon-sm" onClick={() => openEdit(b)}>
                          <Edit3 className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => removeBrand(b)}>
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
