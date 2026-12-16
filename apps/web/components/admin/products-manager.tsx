"use client";

import * as React from "react";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { formatINR, formatViewCount } from "@aquacare/ui/lib/format";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Textarea } from "@aquacare/ui/components/ui/textarea";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { ImageUploader } from "@/components/admin/image-uploader";
import { SearchableSelect } from "@/components/admin/searchable-select";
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
  avgRating: number;
  reviewCount: number;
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
  const catalogTopRef = React.useRef<HTMLDivElement | null>(null);
  const isFirstPageRender = React.useRef(true);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);

  React.useEffect(() => {
    if (isFirstPageRender.current) {
      isFirstPageRender.current = false;
      return;
    }
    const frame = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      catalogTopRef.current?.scrollIntoView({ behavior: "instant", block: "start" });
    });
    return () => cancelAnimationFrame(frame);
  }, [page]);

  const [editorOpen, setEditorOpen] = React.useState(false);
  const [viewingProduct, setViewingProduct] = React.useState<AdminProduct | null>(null);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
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
  const [viewCount, setViewCount] = React.useState("0");
  const [avgRating, setAvgRating] = React.useState("0");
  const [reviewCount, setReviewCount] = React.useState("0");
  const [status, setStatus] = React.useState<"DRAFT" | "PUBLISHED" | "ARCHIVED">("PUBLISHED");
  const [isFeatured, setIsFeatured] = React.useState(false);
  const [isPopular, setIsPopular] = React.useState(false);
  const [images, setImages] = React.useState<Array<{ url: string; altText: string }>>([
    { url: "", altText: "" },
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
          avgRating: Number(p.avgRating ?? 0),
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
    setViewCount("0");
    setAvgRating("0");
    setReviewCount("0");
    setStatus("PUBLISHED");
    setIsFeatured(false);
    setIsPopular(false);
    setImages([{ url: "", altText: "" }]);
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
    setViewCount(String(p.viewCount));
    setAvgRating(String(p.avgRating ?? 0));
    setReviewCount(String(p.reviewCount ?? 0));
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
    setFormError(null);

    const validImages = images.filter((i) => i.url.trim().length > 0);
    if (!name.trim() || name.trim().length < 2) {
      setFormError("Product Name must be at least 2 characters.");
      return;
    }
    if (!sku.trim() || sku.trim().length < 2 || sku.trim().length > 50) {
      setFormError("SKU must be between 2 and 50 characters.");
      return;
    }
    if (!brandId) {
      setFormError("Please select a Brand.");
      return;
    }
    if (!categoryId) {
      setFormError("Please select a Category.");
      return;
    }
    if (!mrp || !sellingPrice || !costPrice || !taxPercent || (!editingId && initialStock === "")) {
      setFormError("Please fill all required Pricing & Stock fields.");
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setFormError("Product Description must be at least 10 characters.");
      return;
    }
    if (validImages.length === 0) {
      setFormError("Please add at least 1 product image.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        slug: slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        sku: sku.trim(),
        brandId,
        categoryId,
        description: description.trim(),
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
        viewCount: Math.max(0, Math.floor(Number(viewCount) || 0)),
        avgRating: Math.min(5, Math.max(0, Number(avgRating) || 0)),
        reviewCount: Math.max(0, Math.floor(Number(reviewCount) || 0)),
        status,
        isFeatured,
        isPopular,
        images: validImages.map((i, idx) => ({
          url: i.url.trim(),
          altText: i.altText || name.trim(),
          sortOrder: idx,
        })),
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
        const d = (await res.json().catch(() => null)) as { error?: string } | null;
        setFormError(d?.error || `Failed to save product (HTTP ${res.status})`);
        return;
      }
      setEditorOpen(false);
      await refreshList();
    } finally {
      setSaving(false);
    }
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Products Catalog ({products.length})</h1>
          <p className="text-sm text-muted-foreground">
            Water purifiers, RO systems, membranes & spares with dynamic category specs.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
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

      {editorOpen && (
        <Card className="border-primary/40">
          <CardHeader>
            <CardTitle>{editingId ? `Edit Product — ${sku}` : "Create Water Purifier Product"}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProduct} className="space-y-6">
              {formError && (
                <div className="rounded-xl bg-destructive/10 p-3 text-xs font-semibold text-destructive">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5 md:col-span-3">
                  <Label>
                    Product Name (Brand + Model + Technology + Capacity) <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    required
                    minLength={2}
                    maxLength={200}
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
                  <Label>
                    SKU (Max 50 chars) <span className="text-destructive">*</span>
                  </Label>
                  <Input required minLength={2} maxLength={50} value={sku} onChange={(e) => setSku(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>
                    Brand <span className="text-destructive">*</span>
                  </Label>
                  <SearchableSelect
                    options={brands.map((b) => ({ value: b.id, label: b.name }))}
                    value={brandId}
                    onChange={setBrandId}
                    placeholder="Select brand"
                    searchPlaceholder="Search brand..."
                    emptyLabel="No matching brands"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>
                    Category <span className="text-destructive">*</span>
                  </Label>
                  <SearchableSelect
                    options={categories.map((c) => ({ value: c.id, label: c.name }))}
                    value={categoryId}
                    onChange={setCategoryId}
                    placeholder="Select category"
                    searchPlaceholder="Search category..."
                    emptyLabel="No matching categories"
                  />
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
                            <SearchableSelect
                              options={opts.map((o) => ({ value: o, label: o }))}
                              value={attrValues[attr.id] || ""}
                              onChange={(val) =>
                                setAttrValues((prev) => ({ ...prev, [attr.id]: val }))
                              }
                              allLabel={`Select ${attr.name}`}
                              placeholder={`Select ${attr.name}`}
                              searchPlaceholder={`Search ${attr.name.toLowerCase()}...`}
                            />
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
                  <Label>
                    MRP (₹) <span className="text-destructive">*</span>
                  </Label>
                  <Input type="number" min={0} required value={mrp} onChange={(e) => setMrp(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>
                    Selling Price (₹) <span className="text-destructive">*</span>
                  </Label>
                  <Input type="number" min={0} required value={sellingPrice} onChange={(e) => setSellingPrice(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>
                    Cost Price (₹) <span className="text-destructive">*</span>
                  </Label>
                  <Input type="number" min={0} required value={costPrice} onChange={(e) => setCostPrice(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>
                    GST % <span className="text-destructive">*</span>
                  </Label>
                  <Input type="number" min={0} max={28} required value={taxPercent} onChange={(e) => setTaxPercent(e.target.value)} />
                </div>
                {!editingId && (
                  <div className="space-y-1">
                    <Label>
                      Opening Stock <span className="text-destructive">*</span>
                    </Label>
                    <Input type="number" min={0} required value={initialStock} onChange={(e) => setInitialStock(e.target.value)} />
                  </div>
                )}
              </div>

              {/* Description & Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <Label>
                      Product Description <span className="text-destructive">*</span>
                    </Label>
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
                  <Textarea rows={4} required minLength={10} value={description} onChange={(e) => setDescription(e.target.value)} />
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
                      Product Images ({images.length}/{MAX_PRODUCT_IMAGES}) <span className="text-destructive">*</span>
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
                  <div key={idx} className="space-y-1.5 bg-secondary/30 p-2.5 rounded-xl">
                    {idx === 0 && (
                      <Badge variant="aqua" className="text-[10px]">
                        Main Display Image
                      </Badge>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                      <div className="md:col-span-6">
                        <ImageUploader
                          value={img.url}
                          folder="products"
                          placeholder=""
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
                      <div className="md:col-span-2 flex items-center justify-end gap-1">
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
                  </div>
                ))}
              </div>

              {/* Status & Flags */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-5">
                  <div className="w-40">
                    <SearchableSelect
                      options={[
                        { value: "PUBLISHED", label: "Published" },
                        { value: "DRAFT", label: "Draft" },
                        { value: "ARCHIVED", label: "Archived" },
                      ]}
                      value={status}
                      onChange={(val) => setStatus(val as "DRAFT" | "PUBLISHED" | "ARCHIVED")}
                      placeholder="Select status"
                      searchPlaceholder="Search status..."
                    />
                  </div>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={isPopular} onChange={(e) => setIsPopular(e.target.checked)} />
                    Popular / Best Seller
                  </label>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
                    Featured
                  </label>
                  <div className="flex items-center gap-2">
                    <Label className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      View Count
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={viewCount}
                      onChange={(e) => setViewCount(e.target.value)}
                      className="w-24"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Star Rating
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      max={5}
                      step="0.1"
                      value={avgRating}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === "") {
                          setAvgRating("");
                          return;
                        }
                        const num = Number(raw);
                        if (Number.isNaN(num)) return;
                        if (num > 5) setAvgRating("5");
                        else if (num < 0) setAvgRating("0");
                        else setAvgRating(raw);
                      }}
                      className="w-20"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <Label className="text-xs font-medium text-muted-foreground whitespace-nowrap">
                      Reviews
                    </Label>
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      value={reviewCount}
                      onChange={(e) => setReviewCount(e.target.value)}
                      className="w-24"
                    />
                  </div>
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
      <div ref={catalogTopRef} className="scroll-mt-20" />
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
            <SearchableSelect
              options={brands.map((b) => ({ value: b.id, label: b.name }))}
              value={brandFilter}
              onChange={(val) => {
                setBrandFilter(val);
                setPage(1);
              }}
              allLabel="All Brands"
              searchPlaceholder="Search brand..."
              emptyLabel="No matching brands"
            />
            <SearchableSelect
              options={[
                { value: "PUBLISHED", label: "Published" },
                { value: "DRAFT", label: "Draft" },
                { value: "ARCHIVED", label: "Archived" },
              ]}
              value={statusFilter}
              onChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              allLabel="All Statuses"
              searchable={false}
            />
            <SearchableSelect
              options={[
                { value: "newest", label: "Sort: Newest" },
                { value: "price", label: "Sort: Price Low → High" },
                { value: "views", label: "Sort: Most Viewed" },
              ]}
              value={sortBy}
              onChange={(val) => setSortBy(val as "newest" | "price" | "views")}
              placeholder="Sort: Newest"
              searchable={false}
            />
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
                            className="h-9 w-10 rounded-lg object-cover shrink-0"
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
                          <Button variant="ghost" size="icon-sm" onClick={() => setViewingProduct(p)} title="View Details">
                            <Eye className="size-4" />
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
              <Button
                size="xs"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Prev
              </Button>
              <Button
                size="xs"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {viewingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setViewingProduct(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-border bg-white p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <Badge variant={viewingProduct.status === "PUBLISHED" ? "aqua" : "outline"}>
                    {viewingProduct.status}
                  </Badge>
                  {viewingProduct.isPopular && <Badge variant="success">Popular</Badge>}
                  {viewingProduct.isFeatured && <Badge variant="secondary">Featured</Badge>}
                </div>
                <h2 className="text-xl font-bold leading-snug">{viewingProduct.name}</h2>
                <p className="text-xs font-mono text-muted-foreground mt-0.5">
                  SKU: {viewingProduct.sku} · {viewingProduct.brand.name} · {viewingProduct.category.name}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setViewingProduct(null)}
                aria-label="Close product details"
              >
                <X className="size-4" />
              </Button>
            </div>

            {viewingProduct.images.length > 0 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {viewingProduct.images.map((img) => (
                  <img
                    key={img.id}
                    src={img.url}
                    alt={img.altText || viewingProduct.name}
                    className="size-20 rounded-xl border border-border bg-white object-contain p-1 shrink-0"
                  />
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl border border-border p-3">
                <p className="text-muted-foreground">Selling Price</p>
                <p className="text-base font-bold text-primary mt-0.5">
                  {formatINR(viewingProduct.sellingPrice)}
                </p>
                <p className="text-[11px] line-through text-muted-foreground">
                  {formatINR(viewingProduct.mrp)}
                </p>
              </div>
              <div className="rounded-xl border border-border p-3">
                <p className="text-muted-foreground">Cost / GST</p>
                <p className="text-base font-bold mt-0.5">{formatINR(viewingProduct.costPrice)}</p>
                <p className="text-[11px] text-muted-foreground">{viewingProduct.taxPercent}% GST</p>
              </div>
              <div className="rounded-xl border border-border p-3">
                <p className="text-muted-foreground">Available Stock</p>
                <p className="text-base font-bold mt-0.5">
                  {viewingProduct.inventoryItems.reduce(
                    (s, i) => s + (i.currentStock - i.reservedStock),
                    0
                  )}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  Reorder ≤ {viewingProduct.inventoryItems[0]?.reorderLevel ?? 5}
                </p>
              </div>
              <div className="rounded-xl border border-border p-3">
                <p className="text-muted-foreground">Product Views</p>
                <p className="text-base font-bold text-primary mt-0.5">
                  {formatViewCount(viewingProduct.viewCount)}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">/{viewingProduct.slug}</p>
              </div>
            </div>

            {viewingProduct.description && (
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Description
                </p>
                <p className="text-sm text-foreground/90 whitespace-pre-line">
                  {viewingProduct.description}
                </p>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              {Array.isArray(viewingProduct.features) && viewingProduct.features.length > 0 && (
                <div className="rounded-xl border border-border p-3 space-y-1.5">
                  <p className="font-bold uppercase tracking-wider text-muted-foreground">
                    Key Features
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-foreground/90">
                    {(viewingProduct.features as string[]).map((f, idx) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                </div>
              )}
              {Array.isArray(viewingProduct.whatsInBox) && viewingProduct.whatsInBox.length > 0 && (
                <div className="rounded-xl border border-border p-3 space-y-1.5">
                  <p className="font-bold uppercase tracking-wider text-muted-foreground">
                    What&apos;s in the Box
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-foreground/90">
                    {(viewingProduct.whatsInBox as string[]).map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {(viewingProduct.warrantyText || viewingProduct.installationInfo) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {viewingProduct.warrantyText && (
                  <div className="rounded-xl bg-secondary/40 p-3">
                    <p className="font-bold text-muted-foreground">Warranty</p>
                    <p className="mt-0.5 text-foreground">{viewingProduct.warrantyText}</p>
                  </div>
                )}
                {viewingProduct.installationInfo && (
                  <div className="rounded-xl bg-secondary/40 p-3">
                    <p className="font-bold text-muted-foreground">Installation</p>
                    <p className="mt-0.5 text-foreground">{viewingProduct.installationInfo}</p>
                  </div>
                )}
              </div>
            )}

            {viewingProduct.attributeValues.length > 0 && (() => {
              const cat = categories.find((c) => c.id === viewingProduct.categoryId);
              if (!cat) return null;
              const rows = viewingProduct.attributeValues
                .map((av) => ({
                  name: cat.attributes.find((a) => a.id === av.attributeId)?.name,
                  value: av.value,
                }))
                .filter((r) => r.name && r.value);
              if (rows.length === 0) return null;
              return (
                <div className="rounded-xl border border-border p-3 space-y-2 text-xs">
                  <p className="font-bold uppercase tracking-wider text-muted-foreground">
                    Specifications
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {rows.map((r, i) => (
                      <div key={i}>
                        <span className="text-muted-foreground">{r.name}: </span>
                        <span className="font-semibold">{r.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button type="button" variant="outline" onClick={() => setViewingProduct(null)}>
                Close
              </Button>
              <Button
                type="button"
                onClick={() => {
                  const target = viewingProduct;
                  setViewingProduct(null);
                  openEdit(target);
                }}
              >
                Edit Product
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
