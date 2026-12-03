"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  Upload,
} from "lucide-react";
import { formatINR, formatViewCount } from "@aquacare/ui/lib/format";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Select } from "@aquacare/ui/components/ui/select";
import { Textarea } from "@aquacare/ui/components/ui/textarea";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { ImageUploader } from "@/components/image-uploader";
import { downloadCsvFile, toCsv } from "@/lib/csv";

type BrandOpt = { id: string; name: string; slug: string };
type CatOpt = {
  id: string;
  name: string;
  slug: string;
  attributes: Array<{ id: string; name: string; key: string; options: unknown }>;
};

type AdminProduct = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brandId: string;
  categoryId: string;
  description: string;
  shortDescription: string | null;
  features: unknown;
  whatsInBox: unknown;
  warrantyText: string | null;
  installationInfo: string | null;
  mrp: number;
  sellingPrice: number;
  taxPercent: number;
  costPrice: number;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  isFeatured: boolean;
  isPopular: boolean;
  viewCount: number;
  brand: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string };
  images: Array<{ id: string; url: string; altText: string; sortOrder: number }>;
  inventoryItems: Array<{ currentStock: number; reservedStock: number; reorderLevel: number }>;
  attributeValues: Array<{ attributeId: string; value: string }>;
  faqs: Array<{ question: string; answer: string }>;
};

const MAX_PRODUCT_IMAGES = 5;

export function ProductsManager({
  initialProducts,
  brands,
  categories,
}: {
  initialProducts: AdminProduct[];
  brands: BrandOpt[];
  categories: CatOpt[];
}) {
  const [products, setProducts] = React.useState(initialProducts);
  const [search, setSearch] = React.useState("");
  const [brandFilter, setBrandFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [sortBy, setSortBy] = React.useState<"newest" | "price" | "views">("newest");
  const [page, setPage] = React.useState(1);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);

  const [editorOpen, setEditorOpen] = React.useState(false);
  const [importOpen, setImportOpen] = React.useState(false);
  const [csvText, setCsvText] = React.useState(
    "sku,name,slug,brandSlug,categorySlug,mrp,sellingPrice,costPrice,stock\nAQC-NEW-99,Aqua Care Demo RO+UV 10L,aquacare-demo-ro-uv-10l,aqua-care,ro-uv-uf-purifiers,19999,13499,9500,15"
  );
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Form states
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [sku, setSku] = React.useState("");
  const [brandId, setBrandId] = React.useState(brands[0]?.id || "");
  const [categoryId, setCategoryId] = React.useState(categories[0]?.id || "");
  const [description, setDescription] = React.useState("");
  const [shortDescription, setShortDescription] = React.useState("");
  const [featuresText, setFeaturesText] = React.useState("");
  const [boxText, setBoxText] = React.useState("");
  const [warrantyText, setWarrantyText] = React.useState("1 Year Comprehensive Warranty");
  const [installationInfo, setInstallationInfo] = React.useState(
    "Free standard wall-mounted installation within 24-48 hours."
  );
  const [mrp, setMrp] = React.useState("19999");
  const [sellingPrice, setSellingPrice] = React.useState("14999");
  const [costPrice, setCostPrice] = React.useState("10500");
  const [taxPercent, setTaxPercent] = React.useState("18");
  const [initialStock, setInitialStock] = React.useState("15");
  const [status, setStatus] = React.useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">("PUBLISHED");
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [isPopular, setIsPopular] = React.useState(false);
  const [images, setImages] = React.useState<Array<{ url: string; altText: string }>>([
    { url: "/demo/products/ro-royal.svg", altText: "Water purifier front view" },
  ]);
  const [attrValues, setAttrValues] = React.useState<Record<string, string>>({});

  const activeCategory = categories.find((c) => c.id === categoryId);

  const filtered = React.useMemo(() => {
    const list = products.filter((p) => {
      const q = search.toLowerCase();
      if (q && !p.name.toLowerCase().includes(q) && !p.sku.toLowerCase().includes(q)) {
        return false;
      }
      if (brandFilter && p.brandId !== brandFilter) return false;
      if (statusFilter && p.status !== statusFilter) return false;
      return true;
    });
    if (sortBy === "price") list.sort((a, b) => a.sellingPrice - b.sellingPrice);
    if (sortBy === "views") list.sort((a, b) => b.viewCount - a.viewCount);
    return list;
  }, [products, search, brandFilter, statusFilter, sortBy]);

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  async function refreshList() {
    const res = await fetch("/api/products");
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
    }
  }

  function openNew() {
    setEditingId(null);
    setName("");
    setSlug("");
    setSku("");
    setBrandId(brands[0]?.id || "");
    setCategoryId(categories[0]?.id || "");
    setDescription("");
    setShortDescription("");
    setFeaturesText("Multi-stage RO+UV+UF purification\nFood-grade storage tank\nFree installation included");
    setBoxText("1x Water Purifier\n1x Pre-filter kit\nWarranty Card & Tubing");
    setWarrantyText("1 Year Comprehensive Warranty");
    setInstallationInfo("Free standard wall-mounted installation within 24-48 hours.");
    setMrp("19999");
    setSellingPrice("14999");
    setCostPrice("10500");
    setTaxPercent("18");
    setInitialStock("15");
    setStatus("PUBLISHED");
    setIsFeatured(false);
    setIsPopular(false);
    setImages([{ url: "/demo/products/ro-royal.svg", altText: "Water purifier" }]);
    setAttrValues({});
    setEditorOpen(true);
  }

  function openEdit(p: AdminProduct) {
    setEditingId(p.id);
    setName(p.name);
    setSlug(p.slug);
    setSku(p.sku);
    setBrandId(p.brandId);
    setCategoryId(p.categoryId);
    setDescription(p.description);
    setShortDescription(p.shortDescription || "");
    setFeaturesText(Array.isArray(p.features) ? (p.features as string[]).join("\n") : "");
    setBoxText(Array.isArray(p.whatsInBox) ? (p.whatsInBox as string[]).join("\n") : "");
    setWarrantyText(p.warrantyText || "");
    setInstallationInfo(p.installationInfo || "");
    setMrp(String(p.mrp));
    setSellingPrice(String(p.sellingPrice));
    setCostPrice(String(p.costPrice));
    setTaxPercent(String(p.taxPercent));
    setStatus(p.status);
    setIsFeatured(p.isFeatured);
    setIsPopular(p.isPopular);
    setImages(
      p.images.length > 0
        ? p.images.map((i) => ({ url: i.url, altText: i.altText }))
        : [{ url: "/demo/products/ro-royal.svg", altText: p.name }]
    );
    const av: Record<string, string> = {};
    for (const a of p.attributeValues) av[a.attributeId] = a.value;
    setAttrValues(av);
    setEditorOpen(true);
  }

  function moveImage(idx: number, dir: -1 | 1) {
    setImages((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target]!, next[idx]!];
      return next;
    });
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        sku,
        brandId,
        categoryId,
        description,
        shortDescription: shortDescription || null,
        features: featuresText.split("\n").map((s) => s.trim()).filter(Boolean),
        whatsInBox: boxText.split("\n").map((s) => s.trim()).filter(Boolean),
        warrantyText: warrantyText || null,
        installationInfo: installationInfo || null,
        mrp: Number(mrp),
        sellingPrice: Number(sellingPrice),
        costPrice: Number(costPrice),
        taxPercent: Number(taxPercent),
        initialStock: Number(initialStock) || 0,
        status,
        isFeatured,
        isPopular,
        images: images
          .filter((i) => i.url.trim().length > 0)
          .map((i, idx) => ({ url: i.url.trim(), altText: i.altText || name, sortOrder: idx })),
        attributes: Object.entries(attrValues).map(([attributeId, value]) => ({
          attributeId,
          value,
        })),
      };

      const res = await fetch(editingId ? `/api/products/${editingId}` : "/api/products", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json();
        alert(d.error || "Failed to save product");
        return;
      }
      setEditorOpen(false);
      await refreshList();
    } finally {
      setSaving(false);
    }
  }

  async function duplicateProduct(id: string) {
    const res = await fetch(`/api/products/${id}`, { method: "POST" });
    if (res.ok) await refreshList();
  }

  async function deleteOrArchive(p: AdminProduct) {
    if (!confirm(`Delete or archive "${p.name}"?`)) return;
    const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
    if (res.ok) await refreshList();
  }

  async function bulkPublish(nextStatus: "PUBLISHED" | "ARCHIVED") {
    for (const id of selectedIds) {
      await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
    }
    setSelectedIds([]);
    await refreshList();
  }

  async function runCsvImport() {
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) return;
    const headers = lines[0]!.split(",").map((h) => h.trim());
    const rows = lines.slice(1).map((line) => {
      const cols = line.split(",");
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = (cols[i] || "").trim();
      });
      return obj;
    });
    const res = await fetch("/api/products/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    });
    const d = await res.json();
    alert(`Imported: ${d.imported}. Errors: ${(d.errors || []).length}`);
    setImportOpen(false);
    await refreshList();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products Catalog ({products.length})</h1>
          <p className="text-sm text-muted-foreground">
            Water purifiers, RO systems, membranes & spares with dynamic category specs.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setImportOpen(!importOpen)} className="gap-1.5">
            <Upload className="size-4" />
            CSV Import
          </Button>
          <Button
            variant="outline"
            className="gap-1.5"
            onClick={() =>
              downloadCsvFile(
                "aquacare-products.csv",
                toCsv(
                  ["SKU", "Name", "Brand", "Category", "MRP", "SellingPrice", "Stock", "Views", "Status"],
                  filtered.map((p) => [
                    p.sku,
                    p.name,
                    p.brand.name,
                    p.category.name,
                    p.mrp,
                    p.sellingPrice,
                    p.inventoryItems.reduce((s, i) => s + (i.currentStock - i.reservedStock), 0),
                    p.viewCount,
                    p.status,
                  ])
                )
              )
            }
          >
            <Download className="size-4" />
            Export CSV
          </Button>
          <Button onClick={openNew} className="gap-1.5">
            <Plus className="size-4" />
            Add Product
          </Button>
        </div>
      </div>

      {importOpen && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bulk Import Products via CSV</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea rows={5} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="font-mono text-xs" />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setImportOpen(false)}>Cancel</Button>
              <Button onClick={runCsvImport}>Run Import</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {editorOpen && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle>{editingId ? `Edit Product — ${sku}` : "Create Water Purifier Product"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProduct} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5 md:col-span-3">
                  <Label>Product Name (Brand + Model + Technology + Capacity)</Label>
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
                  <Label>SKU (Max 50 chars)</Label>
                  <Input required value={sku} onChange={(e) => setSku(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Brand</Label>
                  <Select value={brandId} onChange={(e) => setBrandId(e.target.value)}>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </Select>
                </div>
              </div>

              {/* Dynamic Category Specs */}
              {activeCategory && activeCategory.attributes.length > 0 && (
                <div className="rounded-xl border border-border bg-secondary/30 p-4 space-y-3">
                  <p className="text-sm font-bold">Purifier Specifications ({activeCategory.name})</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {activeCategory.attributes.map((attr) => {
                      const opts = Array.isArray(attr.options) ? (attr.options as string[]) : [];
                      return (
                        <div key={attr.id} className="space-y-1">
                          <Label className="text-xs">{attr.name}</Label>
                          {opts.length > 0 ? (
                            <Select
                              value={attrValues[attr.id] || ""}
                              onChange={(e) =>
                                setAttrValues((prev) => ({ ...prev, [attr.id]: e.target.value }))
                              }
                            >
                              <option value="">Select {attr.name}</option>
                              {opts.map((o) => (
                                <option key={o} value={o}>{o}</option>
                              ))}
                            </Select>
                          ) : (
                            <Input
                              value={attrValues[attr.id] || ""}
                              onChange={(e) =>
                                setAttrValues((prev) => ({ ...prev, [attr.id]: e.target.value }))
                              }
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pricing & Stock */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="space-y-1">
                  <Label>MRP (₹)</Label>
                  <Input type="number" required value={mrp} onChange={(e) => setMrp(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Selling Price (₹)</Label>
                  <Input type="number" required value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Cost Price (₹)</Label>
                  <Input type="number" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>GST %</Label>
                  <Input type="number" value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} />
                </div>
                {!editingId && (
                  <div className="space-y-1">
                    <Label>Opening Stock</Label>
                    <Input type="number" value={initialStock} onChange={(e) => setInitialStock(e.target.value)} />
                  </div>
                )}
              </div>

              {/* Description & Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <Label>Product Description</Label>
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        onClick={() => setDescription((d) => `${d}\n• `)}
                      >
                        + Bullet
                      </Button>
                    </div>
                  </div>
                  <Textarea rows={4} required value={description} onChange={(e) => setDescription(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Key Features (one per line)</Label>
                  <Textarea rows={3} value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>What&apos;s in the Box (one per line)</Label>
                  <Textarea rows={3} value={boxText} onChange={(e) => setBoxText(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Warranty Details</Label>
                  <Input value={warrantyText} onChange={(e) => setWarrantyText(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Installation Info</Label>
                  <Input value={installationInfo} onChange={(e) => setInstallationInfo(e.target.value)} />
                </div>
              </div>

              {/* Multi-Image Gallery with Reordering & R2 Upload */}
              <div className="rounded-xl border border-border p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Label className="font-bold">
                      Product Images ({images.length}/{MAX_PRODUCT_IMAGES})
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      First image is the main display photo on product cards &amp; gallery (max {MAX_PRODUCT_IMAGES} images).
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={images.length >= MAX_PRODUCT_IMAGES}
                    onClick={() =>
                      setImages((prev) =>
                        prev.length >= MAX_PRODUCT_IMAGES
                          ? prev
                          : [...prev, { url: "", altText: name || "Purifier" }]
                      )
                    }
                  >
                    + Add Image Slot
                  </Button>
                </div>
                {images.map((img, idx) => (
                  <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-secondary/30 p-2.5 rounded-xl">
                    <div className="md:col-span-6 space-y-1">
                      {idx === 0 && (
                        <Badge variant="aqua" className="text-[10px]">
                          Main Display Image
                        </Badge>
                      )}
                      <ImageUploader
                        value={img.url}
                        folder="products"
                        onChange={(url) =>
                          setImages((prev) => prev.map((it, i) => (i === idx ? { ...it, url } : it)))
                        }
                      />
                    </div>
                    <div className="md:col-span-4">
                      <Input
                        placeholder="Descriptive Alt Text"
                        value={img.altText}
                        onChange={(e) =>
                          setImages((prev) =>
                            prev.map((it, i) => (i === idx ? { ...it, altText: e.target.value } : it))
                          )
                        }
                      />
                    </div>
                    <div className="md:col-span-2 flex justify-end gap-1">
                      <Button type="button" size="icon-xs" variant="outline" onClick={() => moveImage(idx, -1)}>
                        <ArrowUp className="size-3.5" />
                      </Button>
                      <Button type="button" size="icon-xs" variant="outline" onClick={() => moveImage(idx, 1)}>
                        <ArrowDown className="size-3.5" />
                      </Button>
                      {images.length > 1 && (
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="size-3.5 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Status & Flags */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-5">
                  <Select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "DRAFT" | "PUBLISHED" | "ARCHIVED")}
                  >
                    <option value="PUBLISHED">Published</option>
                    <option value="DRAFT">Draft</option>
                    <option value="ARCHIVED">Archived</option>
                  </Select>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={isPopular} onChange={(e) => setIsPopular(e.target.checked)} />
                    Popular / Best Seller
                  </label>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                    Featured
                  </label>
                </div>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setEditorOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save Product"}</Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* List & Filters */}
      <Card>
        <CardContent className="p-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search name or SKU..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <Select value={brandFilter} onChange={(e) => { setBrandFilter(e.target.value); setPage(1); }}>
              <option value="">All Brands</option>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="">All Statuses</option>
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ARCHIVED">Archived</option>
            </Select>
            <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as "newest" | "price" | "views")}>
              <option value="newest">Sort: Newest</option>
              <option value="price">Sort: Price Low → High</option>
              <option value="views">Sort: Most Viewed</option>
            </Select>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 rounded-xl bg-secondary p-2.5 text-xs">
              <span className="font-semibold">{selectedIds.length} selected</span>
              <Button size="xs" onClick={() => bulkPublish("PUBLISHED")}>Publish Selected</Button>
              <Button size="xs" variant="outline" onClick={() => bulkPublish("ARCHIVED")}>Archive Selected</Button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-2 w-8">
                    <input
                      type="checkbox"
                      checked={paged.length > 0 && paged.every((p) => selectedIds.includes(p.id))}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? paged.map((p) => p.id) : [])
                      }
                    />
                  </th>
                  <th className="py-3 px-2">Product</th>
                  <th className="py-3 px-2">Brand / Category</th>
                  <th className="py-3 px-2">Price / MRP</th>
                  <th className="py-3 px-2">Stock</th>
                  <th className="py-3 px-2">Views</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paged.map((p) => {
                  const avail = p.inventoryItems.reduce(
                    (s, i) => s + (i.currentStock - i.reservedStock),
                    0
                  );
                  const reorderLevel = p.inventoryItems[0]?.reorderLevel ?? 5;
                  return (
                    <tr key={p.id} className="hover:bg-secondary/30">
                      <td className="py-2.5 px-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                            )
                          }
                        />
                      </td>
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={p.images[0]?.url || "/demo/products/ro-royal.svg"}
                            alt={p.name}
                            className="size-10 rounded-lg border border-border bg-white object-contain p-0.5 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold truncate max-w-xs">{p.name}</p>
                            <p className="text-xs font-mono text-muted-foreground">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-xs">
                        <p className="font-semibold">{p.brand.name}</p>
                        <p className="text-muted-foreground">{p.category.name}</p>
                      </td>
                      <td className="py-2.5 px-2">
                        <p className="font-bold">{formatINR(p.sellingPrice)}</p>
                        <p className="text-xs line-through text-muted-foreground">{formatINR(p.mrp)}</p>
                      </td>
                      <td className="py-2.5 px-2">
                        <Badge
                          variant={
                            avail <= 0 ? "destructive" : avail <= reorderLevel ? "warning" : "success"
                          }
                        >
                          {avail}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-primary font-semibold">
                          <Eye className="size-3.5" />
                          {formatViewCount(p.viewCount)}
                        </span>
                      </td>
                      <td className="py-2.5 px-2">
                        <Badge variant={p.status === "PUBLISHED" ? "aqua" : "outline"}>
                          {p.status}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <div className="inline-flex gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEdit(p)} title="Edit">
                            <Edit3 className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => duplicateProduct(p.id)} title="Duplicate">
                            <Copy className="size-4" />
                          </Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => deleteOrArchive(p)} title="Archive/Delete">
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2">
            <span>
              Page {page} of {totalPages} ({filtered.length} products)
            </span>
            <div className="flex gap-2">
              <Button size="xs" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Prev
              </Button>
              <Button size="xs" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
