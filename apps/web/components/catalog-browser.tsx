"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, LayoutGrid, List, Search, SlidersHorizontal, Star, X } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Select } from "@aquacare/ui/components/ui/select";
import { ProductCard } from "@/components/product-card";
import type { EnrichedProduct } from "@/lib/catalog";

type FilterAttrGroup = {
  key: string;
  name: string;
  options: string[];
};

export function CatalogBrowser({
  products,
  brands,
  categories,
  attributeGroups,
  lockedBrandSlug,
}: {
  products: EnrichedProduct[];
  brands: Array<{ id: string; name: string; slug: string }>;
  categories: Array<{ id: string; name: string; slug: string }>;
  attributeGroups: FilterAttrGroup[];
  lockedBrandSlug?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [brandSearch, setBrandSearch] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");

  // Parse URL params
  const selectedBrands = React.useMemo(
    () => (lockedBrandSlug ? [lockedBrandSlug] : (sp.get("brand")?.split(",").filter(Boolean) ?? [])),
    [sp, lockedBrandSlug]
  );
  const selectedCategory = sp.get("category") || "";
  const queryText = sp.get("q") || "";
  const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : 0;
  const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : 80000;
  const minRating = sp.get("rating") ? Number(sp.get("rating")) : 0;
  const minDiscount = sp.get("discount") ? Number(sp.get("discount")) : 0;
  const inStockOnly = sp.get("inStock") === "1";
  const sortBy = sp.get("sort") || "relevance";
  const page = Math.max(1, Number(sp.get("page") || 1));

  // Dynamic attribute filters from URL: attr_<key>=val1,val2
  const selectedAttrs = React.useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const grp of attributeGroups) {
      const val = sp.get(`attr_${grp.key}`);
      if (val) map[grp.key] = val.split(",").filter(Boolean);
    }
    return map;
  }, [sp, attributeGroups]);

  function updateParams(mutator: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(sp.toString());
    mutator(next);
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function toggleMultiParam(param: string, value: string) {
    updateParams((next) => {
      const cur = next.get(param)?.split(",").filter(Boolean) ?? [];
      const updated = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value];
      if (updated.length > 0) next.set(param, updated.join(","));
      else next.delete(param);
    });
  }

  function clearAll() {
    router.push(pathname, { scroll: false });
  }

  // Filter products
  const filtered = React.useMemo(() => {
    const list = products.filter((p) => {
      if (queryText) {
        const q = queryText.toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.sku.toLowerCase().includes(q) &&
          !p.brand.name.toLowerCase().includes(q) &&
          !p.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (!lockedBrandSlug && selectedBrands.length > 0 && !selectedBrands.includes(p.brand.slug)) {
        return false;
      }
      if (selectedCategory && p.category.slug !== selectedCategory) return false;
      if (p.pricing.effectivePrice < minPrice || p.pricing.effectivePrice > maxPrice) return false;
      if (minRating > 0 && p.avgRating < minRating) return false;
      if (minDiscount > 0 && p.pricing.discountPercent < minDiscount) return false;
      if (inStockOnly && p.stock.availableStock <= 0) return false;

      for (const [key, vals] of Object.entries(selectedAttrs)) {
        if (vals.length === 0) continue;
        const prodAttr = p.attributes.find((a) => a.key === key);
        if (!prodAttr || !vals.includes(prodAttr.value)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case "popularity":
        sorted.sort((a, b) => b.unitsSoldCount + b.viewCount - (a.unitsSoldCount + a.viewCount));
        break;
      case "price_asc":
        sorted.sort((a, b) => a.pricing.effectivePrice - b.pricing.effectivePrice);
        break;
      case "price_desc":
        sorted.sort((a, b) => b.pricing.effectivePrice - a.pricing.effectivePrice);
        break;
      case "newest":
        sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        break;
      case "discount":
        sorted.sort((a, b) => b.pricing.discountPercent - a.pricing.discountPercent);
        break;
      case "rating":
        sorted.sort((a, b) => b.avgRating - a.avgRating);
        break;
      default:
        sorted.sort((a, b) => Number(b.isPopular) - Number(a.isPopular));
    }
    return sorted;
  }, [
    products,
    queryText,
    lockedBrandSlug,
    selectedBrands,
    selectedCategory,
    minPrice,
    maxPrice,
    minRating,
    minDiscount,
    inStockOnly,
    selectedAttrs,
    sortBy,
  ]);

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  // Live counts per brand & category
  const brandCounts = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) m.set(p.brand.slug, (m.get(p.brand.slug) || 0) + 1);
    return m;
  }, [products]);
  const categoryCounts = React.useMemo(() => {
    const m = new Map<string, number>();
    for (const p of products) m.set(p.category.slug, (m.get(p.category.slug) || 0) + 1);
    return m;
  }, [products]);

  const activeChips: Array<{ label: string; onClear: () => void }> = [];
  if (queryText) activeChips.push({ label: `Search: "${queryText}"`, onClear: () => updateParams((n) => n.delete("q")) });
  if (!lockedBrandSlug) {
    for (const b of selectedBrands) {
      activeChips.push({ label: `Brand: ${b}`, onClear: () => toggleMultiParam("brand", b) });
    }
  }
  if (selectedCategory) activeChips.push({ label: `Category: ${selectedCategory}`, onClear: () => updateParams((n) => n.delete("category")) });
  if (minRating > 0) activeChips.push({ label: `${minRating}★ & up`, onClear: () => updateParams((n) => n.delete("rating")) });
  if (minDiscount > 0) activeChips.push({ label: `${minDiscount}%+ Off`, onClear: () => updateParams((n) => n.delete("discount")) });
  if (inStockOnly) activeChips.push({ label: "In Stock Only", onClear: () => updateParams((n) => n.delete("inStock")) });
  if (minPrice > 0 || maxPrice < 80000) {
    activeChips.push({
      label: `${formatINR(minPrice)} – ${formatINR(maxPrice)}`,
      onClear: () => updateParams((n) => { n.delete("minPrice"); n.delete("maxPrice"); }),
    });
  }
  for (const [k, vals] of Object.entries(selectedAttrs)) {
    for (const v of vals) {
      activeChips.push({ label: v, onClear: () => toggleMultiParam(`attr_${k}`, v) });
    }
  }

  const sidebarContent = (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between border-b border-border pb-3">
        <span className="font-bold flex items-center gap-1.5 text-foreground">
          <SlidersHorizontal className="size-4 text-primary" />
          Filters
        </span>
        {activeChips.length > 0 && (
          <button type="button" onClick={clearAll} className="text-xs font-semibold text-primary hover:underline">
            Clear all
          </button>
        )}
      </div>

      {/* Category */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Category</p>
        <div className="space-y-1.5">
          <label className="flex items-center justify-between text-xs cursor-pointer">
            <span className="flex items-center gap-2">
              <input
                type="radio"
                name="cat"
                checked={!selectedCategory}
                onChange={() => updateParams((n) => n.delete("category"))}
              />
              All Categories
            </span>
            <span className="text-muted-foreground">({products.length})</span>
          </label>
          {categories.map((c) => (
            <label key={c.id} className="flex items-center justify-between text-xs cursor-pointer">
              <span className="flex items-center gap-2">
                <input
                  type="radio"
                  name="cat"
                  checked={selectedCategory === c.slug}
                  onChange={() => updateParams((n) => n.set("category", c.slug))}
                />
                {c.name}
              </span>
              <span className="text-muted-foreground">({categoryCounts.get(c.slug) || 0})</span>
            </label>
          ))}
        </div>
      </div>

      {/* Brand Multi-select + Search */}
      {!lockedBrandSlug && (
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Brand</p>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={brandSearch}
              onChange={(e) => setBrandSearch(e.target.value)}
              placeholder="Search brand..."
              className="h-8 pl-8 text-xs"
            />
          </div>
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {brands
              .filter((b) => b.name.toLowerCase().includes(brandSearch.toLowerCase()))
              .map((b) => (
                <label key={b.id} className="flex items-center justify-between text-xs cursor-pointer">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(b.slug)}
                      onChange={() => toggleMultiParam("brand", b.slug)}
                    />
                    {b.name}
                  </span>
                  <span className="text-muted-foreground">({brandCounts.get(b.slug) || 0})</span>
                </label>
              ))}
          </div>
        </div>
      )}

      {/* Price Range */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Price Range (₹)</p>
        <input
          type="range"
          min={500}
          max={80000}
          step={500}
          value={maxPrice}
          onChange={(e) => updateParams((n) => n.set("maxPrice", e.target.value))}
          className="w-full accent-primary"
        />
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            placeholder="Min"
            value={minPrice || ""}
            onChange={(e) =>
              updateParams((n) => (e.target.value ? n.set("minPrice", e.target.value) : n.delete("minPrice")))
            }
            className="h-8 text-xs"
          />
          <Input
            type="number"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateParams((n) => n.set("maxPrice", e.target.value || "80000"))}
            className="h-8 text-xs"
          />
        </div>
      </div>

      {/* Customer Rating */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Customer Rating</p>
        {[4, 3].map((r) => (
          <label key={r} className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="radio"
              name="rating"
              checked={minRating === r}
              onChange={() => updateParams((n) => n.set("rating", String(r)))}
            />
            <span className="inline-flex items-center gap-1">
              {r} <Star className="size-3 fill-amber-400 text-amber-400" /> &amp; above
            </span>
          </label>
        ))}
      </div>

      {/* Discount */}
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Discount</p>
        {[10, 20, 30].map((d) => (
          <label key={d} className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="radio"
              name="discount"
              checked={minDiscount === d}
              onChange={() => updateParams((n) => n.set("discount", String(d)))}
            />
            {d}% or more
          </label>
        ))}
      </div>

      {/* DB-Driven Category Attributes */}
      {attributeGroups.map((grp) => (
        <div key={grp.key} className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{grp.name}</p>
          <div className="space-y-1.5">
            {grp.options.map((opt) => (
              <label key={opt} className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={(selectedAttrs[grp.key] || []).includes(opt)}
                  onChange={() => toggleMultiParam(`attr_${grp.key}`, opt)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        </div>
      ))}

      {/* Availability */}
      <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-2 border-t border-border">
        <input
          type="checkbox"
          checked={inStockOnly}
          onChange={(e) =>
            updateParams((n) => (e.target.checked ? n.set("inStock", "1") : n.delete("inStock")))
          }
        />
        Exclude Out of Stock
      </label>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:col-span-3 aqua-card p-5 sticky top-24">
        {sidebarContent}
      </aside>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full overflow-y-auto p-5">
            <div className="flex justify-end mb-2">
              <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                <X className="size-5" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Results Area */}
      <div className="lg:col-span-9 space-y-4">
        <div className="aqua-card p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden gap-1.5"
            >
              <Filter className="size-4" />
              Filters
            </Button>
            <p className="text-sm font-semibold text-foreground">
              Showing <span className="text-primary">{filtered.length}</span> purifiers &amp; spares
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={sortBy}
              onChange={(e) => updateParams((n) => n.set("sort", e.target.value))}
              className="h-9 text-xs w-44"
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="popularity">Sort: Popularity</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Sort: Newest First</option>
              <option value="discount">Sort: Highest Discount</option>
              <option value="rating">Sort: Customer Rating</option>
            </Select>

            <div className="hidden sm:flex rounded-xl border border-border p-0.5 bg-muted">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Grid view"
                className={`rounded-lg p-1.5 ${viewMode === "grid" ? "bg-white text-primary shadow-xs" : "text-muted-foreground"}`}
              >
                <LayoutGrid className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="List view"
                className={`rounded-lg p-1.5 ${viewMode === "list" ? "bg-white text-primary shadow-xs" : "text-muted-foreground"}`}
              >
                <List className="size-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Active Filter Chips */}
        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {activeChips.map((c, idx) => (
              <Badge
                key={idx}
                variant="aqua"
                className="cursor-pointer gap-1 py-1 px-3"
                onClick={c.onClear}
              >
                <span>{c.label}</span>
                <X className="size-3" />
              </Badge>
            ))}
            <button type="button" onClick={clearAll} className="text-xs font-semibold text-primary hover:underline ml-1">
              Clear all
            </button>
          </div>
        )}

        {/* Product Grid/List */}
        {paged.length === 0 ? (
          <div className="aqua-card p-12 text-center space-y-3">
            <p className="text-lg font-bold">No water purifiers match these filters</p>
            <p className="text-sm text-muted-foreground">Try clearing a filter or broadening your price range.</p>
            <Button onClick={clearAll}>Reset Filters</Button>
          </div>
        ) : (
          <div
            className={
              viewMode === "grid"
                ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4"
                : "space-y-4"
            }
          >
            {paged.map((p) => (
              <ProductCard key={p.id} product={p} layout={viewMode} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-4">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => {
                const next = new URLSearchParams(sp.toString());
                next.set("page", String(page - 1));
                router.push(`${pathname}?${next.toString()}`);
              }}
            >
              Previous
            </Button>
            <span className="text-xs font-semibold text-muted-foreground px-3">
              Page {page} of {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => {
                const next = new URLSearchParams(sp.toString());
                next.set("page", String(page + 1));
                router.push(`${pathname}?${next.toString()}`);
              }}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
