"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, Filter, LayoutGrid, List, Search, Star, X } from "lucide-react";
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
  const pathname = usePathname();
  const sp = useSearchParams();
  const externalQs = sp.toString();
  const [prevExternalQs, setPrevExternalQs] = React.useState(externalQs);
  const [qsState, setQsState] = React.useState(externalQs);

  if (externalQs !== prevExternalQs) {
    setPrevExternalQs(externalQs);
    setQsState(externalQs);
  }

  const activeParams = React.useMemo(() => new URLSearchParams(qsState), [qsState]);

  const [mobileFiltersOpen, setMobileFiltersOpen] = React.useState(false);
  const [brandSearch, setBrandSearch] = React.useState("");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [openSections, setOpenSections] = React.useState<Record<string, boolean>>({});
  const [priceDraft, setPriceDraft] = React.useState<{ min: number; max: number } | null>(null);

  const catalogMaxPrice = React.useMemo(() => {
    if (products.length === 0) return 80000;
    const highest = Math.max(...products.map((p) => p.pricing.effectivePrice));
    return Math.max(1000, Math.ceil(highest / 500) * 500);
  }, [products]);

  function toggleSection(key: string) {
    setOpenSections((prev) => ({ ...prev, [key]: !(prev[key] ?? false) }));
  }

  // Parse URL params from reactive client state (no server round-trip on filter clicks)
  const selectedBrands = React.useMemo(
    () => (lockedBrandSlug ? [lockedBrandSlug] : (activeParams.get("brand")?.split(",").filter(Boolean) ?? [])),
    [activeParams, lockedBrandSlug]
  );
  const selectedCategory = activeParams.get("category") || "";
  const queryText = activeParams.get("q") || "";
  const minPrice = activeParams.get("minPrice") ? Math.max(0, Number(activeParams.get("minPrice"))) : 0;
  const maxPrice = activeParams.get("maxPrice")
    ? Math.min(catalogMaxPrice, Number(activeParams.get("maxPrice")))
    : catalogMaxPrice;
  const minRating = activeParams.get("rating") ? Number(activeParams.get("rating")) : 0;
  const minDiscount = activeParams.get("discount") ? Number(activeParams.get("discount")) : 0;
  const availabilityParam = activeParams.get("availability")?.split(",").filter(Boolean) ?? [];
  const inStockSelected = activeParams.get("inStock") === "1" || availabilityParam.includes("in");
  const outOfStockSelected = availabilityParam.includes("out");
  const sortBy = activeParams.get("sort") || "relevance";
  const page = Math.max(1, Number(activeParams.get("page") || 1));

  const effectiveSliderMin = priceDraft?.min ?? minPrice;
  const effectiveSliderMax = priceDraft?.max ?? maxPrice;

  // Dynamic attribute filters from URL: attr_<key>=val1,val2
  const selectedAttrs = React.useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const grp of attributeGroups) {
      const val = activeParams.get(`attr_${grp.key}`);
      if (val) map[grp.key] = val.split(",").filter(Boolean);
    }
    return map;
  }, [activeParams, attributeGroups]);

  function applyQueryString(next: URLSearchParams, resetPage = true) {
    if (resetPage) next.delete("page");
    const qs = next.toString();
    setQsState(qs);
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
    }
  }

  function updateParams(mutator: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(qsState);
    mutator(next);
    applyQueryString(next, true);
  }

  function toggleAvailability(mode: "in" | "out") {
    updateParams((next) => {
      const cur = new Set(next.get("availability")?.split(",").filter(Boolean) ?? []);
      if (next.get("inStock") === "1") {
        cur.add("in");
        next.delete("inStock");
      }
      if (cur.has(mode)) cur.delete(mode);
      else cur.add(mode);
      if (cur.size > 0) next.set("availability", Array.from(cur).join(","));
      else next.delete("availability");
    });
  }

  function commitPriceRange(nextMin: number, nextMax: number) {
    const clampedMin = Math.max(0, Math.min(nextMin, catalogMaxPrice));
    const clampedMax = Math.max(clampedMin, Math.min(nextMax, catalogMaxPrice));
    setPriceDraft(null);
    updateParams((next) => {
      if (clampedMin > 0) next.set("minPrice", String(clampedMin));
      else next.delete("minPrice");
      if (clampedMax < catalogMaxPrice) next.set("maxPrice", String(clampedMax));
      else next.delete("maxPrice");
    });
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
    setPriceDraft(null);
    applyQueryString(new URLSearchParams(), false);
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
      if (inStockSelected && !outOfStockSelected && p.stock.availableStock <= 0) return false;
      if (outOfStockSelected && !inStockSelected && p.stock.availableStock > 0) return false;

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
    inStockSelected,
    outOfStockSelected,
    selectedAttrs,
    sortBy,
  ]);

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  // Live counts per availability, brand, category & attribute option
  const { inStockCount, outOfStockCount } = React.useMemo(() => {
    let inC = 0;
    let outC = 0;
    for (const p of products) {
      if (p.stock.availableStock > 0) inC += 1;
      else outC += 1;
    }
    return { inStockCount: inC, outOfStockCount: outC };
  }, [products]);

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

  const attrValueCounts = React.useMemo(() => {
    const map = new Map<string, Map<string, number>>();
    for (const p of products) {
      for (const a of p.attributes) {
        let optMap = map.get(a.key);
        if (!optMap) {
          optMap = new Map<string, number>();
          map.set(a.key, optMap);
        }
        optMap.set(a.value, (optMap.get(a.value) || 0) + 1);
      }
    }
    return map;
  }, [products]);

  const ratingCounts = React.useMemo(
    () => ({
      4: products.filter((p) => p.avgRating >= 4).length,
      3: products.filter((p) => p.avgRating >= 3).length,
    }),
    [products]
  );

  const discountCounts = React.useMemo(
    () => ({
      10: products.filter((p) => p.pricing.discountPercent >= 10).length,
      20: products.filter((p) => p.pricing.discountPercent >= 20).length,
      30: products.filter((p) => p.pricing.discountPercent >= 30).length,
    }),
    [products]
  );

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
  if (inStockSelected && !outOfStockSelected) activeChips.push({ label: "In Stock", onClear: () => toggleAvailability("in") });
  if (outOfStockSelected && !inStockSelected) activeChips.push({ label: "Out of Stock", onClear: () => toggleAvailability("out") });
  if (minPrice > 0 || maxPrice < catalogMaxPrice) {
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

  const sliderMinPct = Math.min(100, Math.max(0, (effectiveSliderMin / catalogMaxPrice) * 100));
  const sliderMaxPct = Math.min(100, Math.max(sliderMinPct, (effectiveSliderMax / catalogMaxPrice) * 100));

  function renderFilterSection(
    key: string,
    title: string,
    body: React.ReactNode,
    hasBorder = true
  ) {
    const isOpen = openSections[key] ?? false;
    return (
      <div key={key} className={hasBorder ? "border-b border-border/80 pb-4" : ""}>
        <button
          type="button"
          onClick={() => toggleSection(key)}
          className="flex w-full items-center justify-between gap-2 py-1 text-left text-sm font-semibold text-foreground hover:text-primary transition-colors cursor-pointer"
        >
          <span className="truncate">{title}</span>
          {isOpen ? (
            <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          )}
        </button>
        {isOpen && <div className="pt-3">{body}</div>}
      </div>
    );
  }

  const sidebarContent = (
    <div className="w-full min-w-0 space-y-4 text-sm">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <span className="text-base font-bold text-primary">Filter</span>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="shrink-0 text-xs font-semibold text-primary hover:underline cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Availability */}
      {renderFilterSection(
        "availability",
        "Availability",
        <div className="space-y-2">
          <label className="flex items-center gap-2.5 text-xs text-foreground/90 cursor-pointer">
            <input
              type="checkbox"
              checked={inStockSelected}
              onChange={() => toggleAvailability("in")}
              className="size-3.5 rounded border-border accent-primary cursor-pointer"
            />
            <span>In stock ({inStockCount})</span>
          </label>
          <label className="flex items-center gap-2.5 text-xs text-foreground/90 cursor-pointer">
            <input
              type="checkbox"
              checked={outOfStockSelected}
              onChange={() => toggleAvailability("out")}
              className="size-3.5 rounded border-border accent-primary cursor-pointer"
            />
            <span>Out of stock ({outOfStockCount})</span>
          </label>
        </div>
      )}

      {/* Dual-Handle Price Range Slider + ₹ Inputs */}
      {renderFilterSection(
        "price",
        "Price",
        <div className="space-y-4">
          <div className="mx-1.5 relative h-6 flex items-center select-none">
            <div className="h-1 w-full rounded-full bg-border" />
            <div
              className="absolute h-1 rounded-full bg-primary"
              style={{
                left: `${sliderMinPct}%`,
                width: `${Math.max(0, sliderMaxPct - sliderMinPct)}%`,
              }}
            />
            <input
              type="range"
              min={0}
              max={catalogMaxPrice}
              step={500}
              aria-label="Minimum price"
              value={effectiveSliderMin}
              onChange={(e) => {
                const v = Math.min(Number(e.target.value), effectiveSliderMax - 500);
                setPriceDraft({ min: Math.max(0, v), max: effectiveSliderMax });
              }}
              onPointerUp={() => {
                if (priceDraft) commitPriceRange(priceDraft.min, priceDraft.max);
              }}
              onKeyUp={() => {
                if (priceDraft) commitPriceRange(priceDraft.min, priceDraft.max);
              }}
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:cursor-pointer"
            />
            <input
              type="range"
              min={0}
              max={catalogMaxPrice}
              step={500}
              aria-label="Maximum price"
              value={effectiveSliderMax}
              onChange={(e) => {
                const v = Math.max(Number(e.target.value), effectiveSliderMin + 500);
                setPriceDraft({ min: effectiveSliderMin, max: Math.min(catalogMaxPrice, v) });
              }}
              onPointerUp={() => {
                if (priceDraft) commitPriceRange(priceDraft.min, priceDraft.max);
              }}
              onKeyUp={() => {
                if (priceDraft) commitPriceRange(priceDraft.min, priceDraft.max);
              }}
              className="pointer-events-none absolute inset-0 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[3px] [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-sm [&::-webkit-slider-thumb]:cursor-pointer [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-[3px] [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                ₹
              </span>
              <Input
                type="number"
                min={0}
                max={effectiveSliderMax}
                value={effectiveSliderMin}
                onChange={(e) => commitPriceRange(Number(e.target.value) || 0, effectiveSliderMax)}
                className="h-9 w-full pl-6 pr-2 text-right text-xs"
                aria-label="Minimum price input"
              />
            </div>
            <span className="text-xs text-muted-foreground shrink-0">-</span>
            <div className="relative flex-1 min-w-0">
              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                ₹
              </span>
              <Input
                type="number"
                min={effectiveSliderMin}
                max={catalogMaxPrice}
                value={effectiveSliderMax}
                onChange={(e) =>
                  commitPriceRange(effectiveSliderMin, Number(e.target.value) || catalogMaxPrice)
                }
                className="h-9 w-full pl-6 pr-2 text-right text-xs"
                aria-label="Maximum price input"
              />
            </div>
          </div>
        </div>
      )}

      {/* Purifier Attribute Pill Sections (Capacity, Purification Technology, Installation, TDS, Warranty) */}
      {attributeGroups.map((grp) => {
        const optionCounts = attrValueCounts.get(grp.key);
        const mergedOptions = Array.from(
          new Set([...grp.options, ...(optionCounts ? Array.from(optionCounts.keys()) : [])])
        );
        const visibleOpts = mergedOptions.filter((opt) => (optionCounts?.get(opt) || 0) > 0);
        if (visibleOpts.length === 0) return null;
        return renderFilterSection(
          grp.key,
          grp.name,
          <div className="flex flex-wrap gap-2">
            {visibleOpts.map((opt) => {
              const active = (selectedAttrs[grp.key] || []).includes(opt);
              const count = optionCounts?.get(opt) || 0;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleMultiParam(`attr_${grp.key}`, opt)}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-primary bg-primary text-white shadow-xs"
                      : "border-border bg-white text-foreground hover:border-primary/60 hover:text-primary"
                  }`}
                >
                  {opt} ({count})
                </button>
              );
            })}
          </div>
        );
      })}

      {/* Category */}
      {categories.length > 0 &&
        renderFilterSection(
          "category",
          "Category",
          <div className="space-y-2">
            <label className="flex items-center gap-2.5 text-xs text-foreground/90 cursor-pointer">
              <input
                type="radio"
                name="cat"
                checked={!selectedCategory}
                onChange={() => updateParams((n) => n.delete("category"))}
                className="accent-primary"
              />
              <span>All Categories ({products.length})</span>
            </label>
            {categories.map((c) => (
              <label key={c.id} className="flex items-center gap-2.5 text-xs text-foreground/90 cursor-pointer">
                <input
                  type="radio"
                  name="cat"
                  checked={selectedCategory === c.slug}
                  onChange={() => updateParams((n) => n.set("category", c.slug))}
                  className="accent-primary"
                />
                <span>
                  {c.name} ({categoryCounts.get(c.slug) || 0})
                </span>
              </label>
            ))}
          </div>
        )}

      {/* Brand Multi-select + Search */}
      {!lockedBrandSlug &&
        brands.length > 0 &&
        renderFilterSection(
          "brand",
          "Brand",
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={brandSearch}
                onChange={(e) => setBrandSearch(e.target.value)}
                placeholder="Search brand..."
                className="h-8 pl-8 text-xs"
              />
            </div>
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {brands
                .filter((b) => b.name.toLowerCase().includes(brandSearch.toLowerCase()))
                .map((b) => (
                  <label key={b.id} className="flex items-center gap-2.5 text-xs text-foreground/90 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedBrands.includes(b.slug)}
                      onChange={() => toggleMultiParam("brand", b.slug)}
                      className="size-3.5 rounded border-border accent-primary cursor-pointer"
                    />
                    <span>
                      {b.name} ({brandCounts.get(b.slug) || 0})
                    </span>
                  </label>
                ))}
            </div>
          </div>
        )}

      {/* Customer Rating */}
      {renderFilterSection(
        "rating",
        "Customer Rating",
        <div className="space-y-2">
          {([4, 3] as const).map((r) => (
            <label key={r} className="flex items-center gap-2.5 text-xs cursor-pointer">
              <input
                type="radio"
                name="rating"
                checked={minRating === r}
                onChange={() => updateParams((n) => n.set("rating", String(r)))}
                className="accent-primary"
              />
              <span className="inline-flex items-center gap-1">
                {r} <Star className="size-3 fill-amber-400 text-amber-400" /> &amp; above ({ratingCounts[r]})
              </span>
            </label>
          ))}
        </div>
      )}

      {/* Discount */}
      {renderFilterSection(
        "discount",
        "Discount",
        <div className="space-y-2">
          {([10, 20, 30] as const).map((d) => (
            <label key={d} className="flex items-center gap-2.5 text-xs cursor-pointer">
              <input
                type="radio"
                name="discount"
                checked={minDiscount === d}
                onChange={() => updateParams((n) => n.set("discount", String(d)))}
                className="accent-primary"
              />
              <span>
                {d}% or more ({discountCounts[d]})
              </span>
            </label>
          ))}
        </div>,
        false
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:col-span-3 min-w-0 w-full aqua-card p-4 sm:p-5 sticky top-24">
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
      <div className="lg:col-span-9 min-w-0 space-y-4">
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
                ? "grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4"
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
                const next = new URLSearchParams(qsState);
                next.set("page", String(page - 1));
                applyQueryString(next, false);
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
                const next = new URLSearchParams(qsState);
                next.set("page", String(page + 1));
                applyQueryString(next, false);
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
