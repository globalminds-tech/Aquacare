"use client";

import * as React from "react";
import { Edit3, FileText, HelpCircle, Image as ImageIcon, Plus, Save, Sparkles, Trash2, Video } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Select } from "@aquacare/ui/components/ui/select";
import { Textarea } from "@aquacare/ui/components/ui/textarea";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import {
  classifyTestimonialSection,
  stripTestimonialSectionTag,
} from "@aquacare/ui/lib/testimonials";
import { BannerUploader } from "@/components/banner-uploader";
import { ImageUploader } from "@/components/image-uploader";

type BannerRow = {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  positionX: number;
  positionY: number;
  ctaText: string | null;
  ctaUrl: string | null;
  sortOrder: number;
  isActive: boolean;
};

function isVideoMediaUrl(url: string): boolean {
  const clean = url.split("?")[0]?.toLowerCase() ?? "";
  return clean.endsWith(".mp4") || clean.endsWith(".webm") || clean.endsWith(".mov") || clean.endsWith(".m4v");
}

type TestimonialRow = {
  id: string;
  platform: "INSTAGRAM" | "YOUTUBE" | "VIDEO" | "TEXT";
  embedUrl: string | null;
  authorName: string;
  authorRole: string | null;
  rating: number;
  quote: string | null;
  thumbnailUrl: string | null;
  sortOrder: number;
};

type CmsPageRow = {
  id: string;
  slug: string;
  title: string;
  content: string;
};

type FaqRow = {
  id: string;
  category: string;
  question: string;
  answer: string;
};

type BrandOption = {
  id: string;
  name: string;
  slug: string;
};

type CategoryOption = {
  id: string;
  name: string;
  slug: string;
};

type ProductOption = {
  id: string;
  name: string;
  slug: string;
  brand: { name: string };
};

type BannerLinkType = "shop" | "brand" | "product" | "category" | "offers" | "brands" | "custom";

function detectBannerLinkType(
  url: string | null | undefined,
  brands: BrandOption[],
  categories: CategoryOption[],
  products: ProductOption[],
): BannerLinkType {
  const clean = (url || "").trim();
  if (!clean || clean === "/shop") return "shop";
  if (clean === "/offers") return "offers";
  if (clean === "/brands") return "brands";
  if (clean.startsWith("/brands/")) {
    const slug = clean.slice("/brands/".length);
    if (brands.some((b) => b.slug === slug)) return "brand";
  }
  if (clean.startsWith("/products/")) {
    const slug = clean.slice("/products/".length);
    if (products.some((p) => p.slug === slug)) return "product";
  }
  if (clean.startsWith("/shop?category=")) {
    const slug = clean.slice("/shop?category=".length);
    if (categories.some((c) => c.slug === slug)) return "category";
  }
  return "custom";
}

function formatBannerDestination(
  url: string | null | undefined,
  brands: BrandOption[],
  categories: CategoryOption[],
  products: ProductOption[],
): string {
  const clean = (url || "").trim();
  if (!clean || clean === "/shop") return "All Products";
  if (clean === "/offers") return "Flash Offers";
  if (clean === "/brands") return "All Brands";
  if (clean.startsWith("/brands/")) {
    const brand = brands.find((b) => b.slug === clean.slice("/brands/".length));
    if (brand) return `Brand: ${brand.name}`;
  }
  if (clean.startsWith("/products/")) {
    const prod = products.find((p) => p.slug === clean.slice("/products/".length));
    if (prod) return `Product: ${prod.name}`;
  }
  if (clean.startsWith("/shop?category=")) {
    const cat = categories.find((c) => c.slug === clean.slice("/shop?category=".length));
    if (cat) return `Category: ${cat.name}`;
  }
  return clean;
}

export function CmsManager({
  initialBanners,
  initialTestimonials,
  initialPages,
  initialFaqs,
  initialGuidance = {},
  brands = [],
  categories = [],
  products = [],
}: {
  initialBanners: BannerRow[];
  initialTestimonials: TestimonialRow[];
  initialPages: CmsPageRow[];
  initialFaqs: FaqRow[];
  initialGuidance?: Record<string, string>;
  brands?: BrandOption[];
  categories?: CategoryOption[];
  products?: ProductOption[];
}) {
  const [banners, setBanners] = React.useState(initialBanners);
  const [testimonials, setTestimonials] = React.useState(initialTestimonials);
  const [pages, setPages] = React.useState(() => initialPages.filter((p) => p.slug !== "about"));
  const [faqs, setFaqs] = React.useState(initialFaqs);
  const [tab, setTab] = React.useState<"banners" | "testimonials" | "guidance" | "pages" | "faqs">("banners");

  // Expert Guidance section state
  const [gVideoUrl, setGVideoUrl] = React.useState(initialGuidance.videoUrl || "");
  const [gBadge, setGBadge] = React.useState(initialGuidance.badgeText || "EXPERT GUIDANCE");
  const [gTitle, setGTitle] = React.useState(initialGuidance.title || "Get Free Advice for the Right");
  const [gHighlight, setGHighlight] = React.useState(initialGuidance.highlightText || "Water Purifier");
  const [gDesc, setGDesc] = React.useState(
    initialGuidance.description ||
      "Not sure which purifier to choose? Our experts are here to help you pick the best RO, UV, UF or Alkaline solution for your home or office."
  );
  const [gCta, setGCta] = React.useState(initialGuidance.ctaText || "Get Free Advice on WhatsApp");
  const [gSaving, setGSaving] = React.useState(false);
  const [gStatus, setGStatus] = React.useState<{ ok: boolean; text: string } | null>(null);

  // Banner form
  const [editingBannerId, setEditingBannerId] = React.useState<string | null>(null);
  const [bTitle, setBTitle] = React.useState("");
  const [bSub, setBSub] = React.useState("");
  const [bImg, setBImg] = React.useState("");
  const [bPosX, setBPosX] = React.useState(50);
  const [bPosY, setBPosY] = React.useState(50);
  const [bCta, setBCta] = React.useState("Shop Now");
  const [bUrl, setBUrl] = React.useState("/shop");
  const [bLinkType, setBLinkType] = React.useState<BannerLinkType>("shop");
  const [bSortOrder, setBSortOrder] = React.useState("1");
  const [bIsActive, setBIsActive] = React.useState(true);
  const [bSaving, setBSaving] = React.useState(false);

  // Testimonial form
  const [tSection, setTSection] = React.useState<"reel" | "review_video" | "text">("reel");
  const [tUrl, setTUrl] = React.useState("");
  const [tAuthor, setTAuthor] = React.useState("");
  const [tRole, setTRole] = React.useState("");
  const [tQuote, setTQuote] = React.useState("");
  const [tError, setTError] = React.useState<string | null>(null);
  const [tSaving, setTSaving] = React.useState(false);

  // CMS Page edit
  const initialPolicyPages = initialPages.filter((p) => p.slug !== "about");
  const [selectedSlug, setSelectedSlug] = React.useState(initialPolicyPages[0]?.slug || "privacy-policy");
  const currentPage = pages.find((p) => p.slug === selectedSlug);
  const [pTitle, setPTitle] = React.useState(currentPage?.title || "");
  const [pContent, setPContent] = React.useState(currentPage?.content || "");

  // FAQ form
  const [fCat, setFCat] = React.useState("General");
  const [fQ, setFQ] = React.useState("");
  const [fA, setFA] = React.useState("");

  function selectCmsPage(pg: CmsPageRow) {
    setSelectedSlug(pg.slug);
    setPTitle(pg.title);
    setPContent(pg.content);
  }

  async function refresh() {
    const res = await fetch("/api/cms");
    const d = await res.json();
    if (d.banners) setBanners(d.banners);
    if (d.testimonials) setTestimonials(d.testimonials);
    if (d.pages) setPages(d.pages.filter((p: CmsPageRow) => p.slug !== "about"));
    if (d.faqs) setFaqs(d.faqs);
  }

  async function saveGuidance(e: React.FormEvent) {
    e.preventDefault();
    setGStatus(null);
    setGSaving(true);
    try {
      const res = await fetch("/api/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "setting",
          key: "expert_guidance",
          value: {
            videoUrl: gVideoUrl.trim(),
            badgeText: gBadge.trim() || "EXPERT GUIDANCE",
            title: gTitle.trim() || "Get Free Advice for the Right",
            highlightText: gHighlight.trim() || "Water Purifier",
            description: gDesc.trim(),
            ctaText: gCta.trim() || "Get Free Advice on WhatsApp",
          },
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setGStatus({ ok: false, text: data?.error || "Failed to save guidance section" });
      } else {
        setGStatus({ ok: true, text: "Expert Guidance video & content saved!" });
      }
    } finally {
      setGSaving(false);
    }
  }

  function startEditBanner(b: BannerRow) {
    const nextUrl = b.ctaUrl || "/shop";
    setEditingBannerId(b.id);
    setBTitle(b.title);
    setBSub(b.subtitle || "");
    setBImg(b.imageUrl);
    setBPosX(b.positionX ?? 50);
    setBPosY(b.positionY ?? 50);
    setBCta(b.ctaText || "");
    setBUrl(nextUrl);
    setBLinkType(detectBannerLinkType(nextUrl, brands, categories, products));
    setBSortOrder(String(b.sortOrder));
    setBIsActive(b.isActive);
  }

  function resetBannerForm() {
    setEditingBannerId(null);
    setBTitle("");
    setBSub("");
    setBImg("");
    setBPosX(50);
    setBPosY(50);
    setBCta("Shop Now");
    setBUrl("/shop");
    setBLinkType("shop");
    setBSortOrder(String(banners.length + 1));
    setBIsActive(true);
  }

  function handleLinkTypeChange(nextType: BannerLinkType) {
    setBLinkType(nextType);
    if (nextType === "shop") setBUrl("/shop");
    else if (nextType === "offers") setBUrl("/offers");
    else if (nextType === "brands") setBUrl("/brands");
    else if (nextType === "brand") setBUrl(brands[0] ? `/brands/${brands[0].slug}` : "/brands");
    else if (nextType === "product") setBUrl(products[0] ? `/products/${products[0].slug}` : "/shop");
    else if (nextType === "category") setBUrl(categories[0] ? `/shop?category=${categories[0].slug}` : "/shop");
    else if (nextType === "custom" && (!bUrl || bUrl.startsWith("/"))) setBUrl("/shop");
  }

  async function saveBanner(e: React.FormEvent) {
    e.preventDefault();
    if (!bImg.trim()) {
      alert("Please upload or enter a banner image URL.");
      return;
    }
    setBSaving(true);
    try {
      const res = await fetch("/api/cms", {
        method: editingBannerId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "banner",
          ...(editingBannerId ? { id: editingBannerId } : {}),
          title: bTitle,
          subtitle: bSub || null,
          imageUrl: bImg,
          positionX: bPosX,
          positionY: bPosY,
          ctaText: bCta || null,
          ctaUrl: bUrl || null,
          sortOrder: editingBannerId ? Number(bSortOrder) || 0 : banners.length + 1,
          isActive: bIsActive,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        alert(d.error || "Failed to save banner");
        return;
      }
      resetBannerForm();
      await refresh();
    } finally {
      setBSaving(false);
    }
  }

  async function addTestimonial(e: React.FormEvent) {
    e.preventDefault();
    setTError(null);
    if (tSection !== "text" && !tUrl.trim()) {
      setTError("Please upload a video or paste a video URL.");
      return;
    }
    setTSaving(true);
    try {
      const res = await fetch("/api/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "testimonial",
          targetSection: tSection,
          embedUrl: tSection === "text" ? null : tUrl.trim() || null,
          authorName: tAuthor.trim() || null,
          authorRole: tRole.trim() || null,
          quote: tQuote.trim() || null,
          thumbnailUrl: null,
          sortOrder: testimonials.length + 1,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setTError(data?.error || "Failed to save testimonial");
        return;
      }
      setTUrl("");
      setTAuthor("");
      setTRole("");
      setTQuote("");
      await refresh();
    } finally {
      setTSaving(false);
    }
  }

  async function moveTestimonialSection(id: string, nextSection: "reel" | "review_video") {
    const res = await fetch("/api/cms", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "testimonial", id, targetSection: nextSection }),
    });
    if (res.ok) {
      await refresh();
    }
  }

  async function savePage(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "page",
        slug: selectedSlug,
        title: pTitle,
        content: pContent,
      }),
    });
    await refresh();
    alert("CMS Page saved!");
  }

  async function addFaq(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "faq", category: fCat, question: fQ, answer: fA }),
    });
    setFQ("");
    setFA("");
    await refresh();
  }

  async function del(section: string, id: string) {
    await fetch(`/api/cms?section=${section}&id=${id}`, { method: "DELETE" });
    if (section === "banner" && editingBannerId === id) {
      resetBannerForm();
    }
    await refresh();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">CMS, Hero Banners & Video Reels</h1>
        <p className="text-sm text-muted-foreground">
          Manage homepage carousel slides, Instagram Reels / YouTube Shorts testimonials, policy pages & FAQs.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "banners", label: "Hero Banners", icon: ImageIcon },
          { key: "testimonials", label: "Video Reels & Testimonials", icon: Video },
          { key: "guidance", label: "Guidance Video", icon: Sparkles },
          { key: "pages", label: "Static & Policy Pages", icon: FileText },
          { key: "faqs", label: "FAQs", icon: HelpCircle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <Button
              key={t.key}
              variant={tab === t.key ? "default" : "outline"}
              onClick={() => setTab(t.key as typeof tab)}
              className="gap-1.5"
            >
              <Icon className="size-4" />
              {t.label}
            </Button>
          );
        })}
      </div>

      {tab === "banners" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                {editingBannerId ? "Edit Hero Slide" : "Add Hero Slide"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveBanner} className="space-y-3">
                <Input required placeholder="Slide Title" value={bTitle} onChange={(e) => setBTitle(e.target.value)} />
                <Input placeholder="Subtitle" value={bSub} onChange={(e) => setBSub(e.target.value)} />
                <BannerUploader
                  value={bImg}
                  onChange={setBImg}
                  onCropApplied={() => {
                    setBPosX(50);
                    setBPosY(50);
                  }}
                />
                {bImg && (
                  <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
                    <Label className="text-xs font-semibold">Live Frame Preview</Label>
                    <div className="relative rounded-xl overflow-hidden border border-border bg-black/5 aspect-[1903/595] max-h-48 w-full">
                      {isVideoMediaUrl(bImg) ? (
                        <video
                          src={bImg}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                          style={{
                            objectPosition: `${bPosX}% ${bPosY}%`,
                          }}
                        />
                      ) : (
                        <img
                          src={bImg}
                          alt="Hero Banner Preview"
                          className="w-full h-full object-cover"
                          style={{
                            objectPosition: `${bPosX}% ${bPosY}%`,
                          }}
                        />
                      )}
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Button Label</Label>
                    <Input placeholder="e.g. Shop Now" value={bCta} onChange={(e) => setBCta(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Banner Link Destination</Label>
                    <Select
                      value={bLinkType}
                      onChange={(e) => handleLinkTypeChange(e.target.value as BannerLinkType)}
                    >
                      <option value="shop">All Products</option>
                      <option value="brand">Brand</option>
                      <option value="product">Product</option>
                      <option value="category">Category</option>
                      <option value="offers">Flash Offers</option>
                      <option value="brands">All Brands</option>
                      <option value="custom">Custom Link</option>
                    </Select>
                  </div>
                </div>
                {bLinkType === "brand" && (
                  <div className="space-y-1">
                    <Label className="text-xs">Select Brand</Label>
                    <Select
                      value={bUrl.startsWith("/brands/") ? bUrl.slice("/brands/".length) : brands[0]?.slug || ""}
                      onChange={(e) => setBUrl(`/brands/${e.target.value}`)}
                    >
                      {brands.length === 0 && <option value="">No active brands found</option>}
                      {brands.map((b) => (
                        <option key={b.id} value={b.slug}>
                          {b.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
                {bLinkType === "product" && (
                  <div className="space-y-1">
                    <Label className="text-xs">Select Product</Label>
                    <Select
                      value={bUrl.startsWith("/products/") ? bUrl.slice("/products/".length) : products[0]?.slug || ""}
                      onChange={(e) => setBUrl(`/products/${e.target.value}`)}
                    >
                      {products.length === 0 && <option value="">No active products found</option>}
                      {products.map((p) => (
                        <option key={p.id} value={p.slug}>
                          {p.name} ({p.brand.name})
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
                {bLinkType === "category" && (
                  <div className="space-y-1">
                    <Label className="text-xs">Select Category</Label>
                    <Select
                      value={
                        bUrl.startsWith("/shop?category=")
                          ? bUrl.slice("/shop?category=".length)
                          : categories[0]?.slug || ""
                      }
                      onChange={(e) => setBUrl(`/shop?category=${e.target.value}`)}
                    >
                      {categories.length === 0 && <option value="">No active categories found</option>}
                      {categories.map((c) => (
                        <option key={c.id} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                )}
                {bLinkType === "custom" && (
                  <div className="space-y-1">
                    <Label className="text-xs">Custom Destination Path or URL</Label>
                    <Input placeholder="Enter path or URL" value={bUrl} onChange={(e) => setBUrl(e.target.value)} />
                  </div>
                )}
                {editingBannerId && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-2">
                      <Label className="text-xs">Sort Order</Label>
                      <Input
                        type="number"
                        value={bSortOrder}
                        onChange={(e) => setBSortOrder(e.target.value)}
                        className="w-24 h-8"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-medium">
                      <input
                        type="checkbox"
                        checked={bIsActive}
                        onChange={(e) => setBIsActive(e.target.checked)}
                      />
                      Active on homepage
                    </label>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Button type="submit" disabled={bSaving} className="gap-1">
                    {editingBannerId ? <Save className="size-4" /> : <Plus className="size-4" />}
                    {bSaving ? "Saving..." : editingBannerId ? "Update Banner" : "Add Banner"}
                  </Button>
                  {editingBannerId && (
                    <Button type="button" variant="outline" onClick={resetBannerForm}>
                      Cancel
                    </Button>
                  )}
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Active Carousel Slides</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className={`flex items-center justify-between gap-3 rounded-xl border p-3 ${
                    editingBannerId === b.id ? "border-primary bg-secondary/40" : "border-border"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isVideoMediaUrl(b.imageUrl) ? (
                      <video
                        src={b.imageUrl}
                        muted
                        playsInline
                        className="h-11 w-36 rounded-lg object-cover shrink-0"
                        style={{
                          objectPosition: `${b.positionX ?? 50}% ${b.positionY ?? 50}%`,
                        }}
                      />
                    ) : (
                      <img
                        src={b.imageUrl}
                        alt={b.title}
                        className="h-11 w-36 rounded-lg object-cover shrink-0"
                        style={{
                          objectPosition: `${b.positionX ?? 50}% ${b.positionY ?? 50}%`,
                        }}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-sm truncate">{b.title}</p>
                        {!b.isActive && <Badge variant="outline">Paused</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {formatBannerDestination(b.ctaUrl, brands, categories, products)} · {b.positionX ?? 50}% X,{" "}
                        {b.positionY ?? 50}% Y
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Edit banner"
                      onClick={() => startEditBanner(b)}
                    >
                      <Edit3 className="size-4 text-primary" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label="Delete banner"
                      onClick={() => del("banner", b.id)}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "testimonials" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Add Reel / Review Video / Text Review</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addTestimonial} className="space-y-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Homepage Section</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { key: "reel" as const, label: "YouTube Shorts & Insta Reels" },
                      { key: "review_video" as const, label: "Review Videos" },
                      { key: "text" as const, label: "Written Review" },
                    ].map((opt) => (
                      <Button
                        key={opt.key}
                        type="button"
                        size="sm"
                        variant={tSection === opt.key ? "default" : "outline"}
                        onClick={() => setTSection(opt.key)}
                      >
                        {opt.label}
                      </Button>
                    ))}
                  </div>
                </div>
                {tSection !== "text" && (
                  <>
                    <ImageUploader
                      value={tUrl}
                      onChange={setTUrl}
                      folder={tSection === "review_video" ? "review-videos" : "reels"}
                      mediaType="video"
                      buttonLabel="Upload Video"
                      placeholder={
                        tSection === "review_video"
                          ? "Upload MP4/WebM review video or paste YouTube video URL"
                          : "Upload MP4/WebM reel (max 50MB) or paste YouTube Shorts / Instagram Reel URL"
                      }
                    />
                    <p className="text-[11px] text-muted-foreground">
                      {tSection === "review_video"
                        ? "Upload an MP4/WebM customer review video or paste a YouTube video URL to display in the Review Videos section."
                        : "Upload an MP4/WebM file or use a YouTube Shorts / Instagram Reel URL for the Shorts & Reels section."}
                    </p>
                  </>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    required={tSection === "text"}
                    placeholder={tSection === "text" ? "Customer Name *" : "Customer Name (optional)"}
                    value={tAuthor}
                    onChange={(e) => setTAuthor(e.target.value)}
                  />
                  <Input placeholder="City / Purifier Owned" value={tRole} onChange={(e) => setTRole(e.target.value)} />
                </div>
                <Textarea placeholder="Customer quote..." value={tQuote} onChange={(e) => setTQuote(e.target.value)} />
                {tError && <p className="text-xs text-destructive">{tError}</p>}
                <Button type="submit" disabled={tSaving} className="gap-1">
                  <Plus className="size-4" /> {tSaving ? "Saving..." : tSection === "review_video" ? "Publish Review Video" : "Add Testimonial"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Published Reels, Review Videos &amp; Reviews</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {testimonials.map((t) => {
                const section = classifyTestimonialSection(t);
                const isReviewVideo = section === "review_video";
                const sectionLabel =
                  section === "text"
                    ? "Written Review"
                    : isReviewVideo
                      ? "Review Videos"
                      : "Shorts & Reels";

                return (
                  <div key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="aqua">{t.platform}</Badge>
                        <Badge variant="outline">{sectionLabel}</Badge>
                        <span className="font-semibold">{t.authorName}</span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-1">
                        {stripTestimonialSectionTag(t.embedUrl) || t.quote}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {t.platform !== "TEXT" && t.embedUrl && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            moveTestimonialSection(t.id, isReviewVideo ? "reel" : "review_video")
                          }
                          className="h-7 px-2.5 text-[11px]"
                        >
                          {isReviewVideo ? "Move to Shorts" : "Move to Review Videos"}
                        </Button>
                      )}
                      <Button variant="ghost" size="icon-xs" onClick={() => del("testimonial", t.id)}>
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "pages" && (
        <Card>
          <CardContent className="p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              {pages.map((p) => (
                <Button
                  key={p.slug}
                  size="sm"
                  variant={selectedSlug === p.slug ? "default" : "outline"}
                  onClick={() => selectCmsPage(p)}
                >
                  /{p.slug}
                </Button>
              ))}
            </div>
            <form onSubmit={savePage} className="space-y-3">
              <div className="space-y-1">
                <Label>Page Title</Label>
                <Input value={pTitle} onChange={(e) => setPTitle(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Page Content</Label>
                <Textarea rows={8} value={pContent} onChange={(e) => setPContent(e.target.value)} />
              </div>
              <Button type="submit">Save Page</Button>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === "guidance" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Expert Guidance Video &amp; Copy</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveGuidance} className="space-y-3">
                <div className="space-y-1">
                  <Label className="text-xs font-semibold">Right-Side Video (MP4/WebM Upload or YouTube URL)</Label>
                  <ImageUploader
                    value={gVideoUrl}
                    onChange={setGVideoUrl}
                    folder="guidance"
                    mediaType="video"
                    buttonLabel="Upload Video"
                    placeholder="Upload MP4/WebM video (max 50MB) or paste YouTube URL"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Badge Text</Label>
                    <Input value={gBadge} onChange={(e) => setGBadge(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">WhatsApp CTA Text</Label>
                    <Input value={gCta} onChange={(e) => setGCta(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Heading Prefix</Label>
                    <Input value={gTitle} onChange={(e) => setGTitle(e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Highlighted Heading Part</Label>
                    <Input value={gHighlight} onChange={(e) => setGHighlight(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Description</Label>
                  <Textarea rows={3} value={gDesc} onChange={(e) => setGDesc(e.target.value)} />
                </div>
                {gStatus && (
                  <p className={`text-xs font-medium ${gStatus.ok ? "text-success" : "text-destructive"}`}>
                    {gStatus.text}
                  </p>
                )}
                <Button type="submit" disabled={gSaving} className="gap-1.5">
                  <Save className="size-4" />
                  {gSaving ? "Saving..." : "Save Guidance Section"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Video Preview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-border bg-black">
                {gVideoUrl.trim() ? (
                  isVideoMediaUrl(gVideoUrl.trim()) ? (
                    <video
                      src={gVideoUrl.trim()}
                      controls
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-white p-4 text-center">
                      <Video className="size-8 text-sky-300" />
                      <p className="text-xs text-sky-100 break-all">{gVideoUrl.trim()}</p>
                    </div>
                  )
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-white/75 p-4 text-center text-xs">
                    <Video className="size-8" />
                    <p>No video uploaded yet. Upload an MP4/WebM video or paste a YouTube URL on the left.</p>
                  </div>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                Appears directly below the Shop by Category section on the homepage.
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "faqs" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Add FAQ</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addFaq} className="space-y-3">
                <Input placeholder="Category" value={fCat} onChange={(e) => setFCat(e.target.value)} />
                <Input required placeholder="Question" value={fQ} onChange={(e) => setFQ(e.target.value)} />
                <Textarea required placeholder="Answer" value={fA} onChange={(e) => setFA(e.target.value)} />
                <Button type="submit" className="gap-1"><Plus className="size-4" /> Add FAQ</Button>
              </form>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-base">All FAQs</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {faqs.map((f) => (
                <div key={f.id} className="flex items-start justify-between gap-2 rounded-xl border border-border p-3 text-sm">
                  <div>
                    <p className="font-semibold">{f.question}</p>
                    <p className="text-xs text-muted-foreground mt-1">{f.answer}</p>
                  </div>
                  <Button variant="ghost" size="icon-xs" onClick={() => del("faq", f.id)}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
