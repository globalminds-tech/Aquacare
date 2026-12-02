"use client";

import * as React from "react";
import { Edit3, FileText, HelpCircle, Image as ImageIcon, Plus, Save, Trash2, Video } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Textarea } from "@aquacare/ui/components/ui/textarea";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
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

const HERO_FOCAL_PRESETS = [
  { label: "Purifier (Top-Right)", x: 85, y: 15, hint: "Purifier unit on right, copy on left" },
  { label: "Purifier Centered", x: 50, y: 20, hint: "Upper display panel & top purifier frame" },
  { label: "Purifier Left", x: 15, y: 20, hint: "Purifier on left, right-aligned copy" },
  { label: "Center Product", x: 50, y: 50, hint: "Centered purifier, glass & splash graphics" },
  { label: "Faucet / Base", x: 50, y: 80, hint: "Focus on water tap, glass pour & base" },
] as const;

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

export function CmsManager({
  initialBanners,
  initialTestimonials,
  initialPages,
  initialFaqs,
}: {
  initialBanners: BannerRow[];
  initialTestimonials: TestimonialRow[];
  initialPages: CmsPageRow[];
  initialFaqs: FaqRow[];
}) {
  const [banners, setBanners] = React.useState(initialBanners);
  const [testimonials, setTestimonials] = React.useState(initialTestimonials);
  const [pages, setPages] = React.useState(initialPages);
  const [faqs, setFaqs] = React.useState(initialFaqs);
  const [tab, setTab] = React.useState<"banners" | "testimonials" | "pages" | "faqs">("banners");

  // Banner form
  const [editingBannerId, setEditingBannerId] = React.useState<string | null>(null);
  const [bTitle, setBTitle] = React.useState("");
  const [bSub, setBSub] = React.useState("");
  const [bImg, setBImg] = React.useState("");
  const [bPosX, setBPosX] = React.useState(50);
  const [bPosY, setBPosY] = React.useState(50);
  const [bCta, setBCta] = React.useState("Shop Now");
  const [bUrl, setBUrl] = React.useState("/shop");
  const [bSortOrder, setBSortOrder] = React.useState("1");
  const [bIsActive, setBIsActive] = React.useState(true);
  const [bSaving, setBSaving] = React.useState(false);

  // Testimonial form
  const [tUrl, setTUrl] = React.useState("");
  const [tAuthor, setTAuthor] = React.useState("");
  const [tRole, setTRole] = React.useState("");
  const [tQuote, setTQuote] = React.useState("");
  const [tThumb, setTThumb] = React.useState("");

  // CMS Page edit
  const [selectedSlug, setSelectedSlug] = React.useState(initialPages[0]?.slug || "about");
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
    if (d.pages) setPages(d.pages);
    if (d.faqs) setFaqs(d.faqs);
  }

  function startEditBanner(b: BannerRow) {
    setEditingBannerId(b.id);
    setBTitle(b.title);
    setBSub(b.subtitle || "");
    setBImg(b.imageUrl);
    setBPosX(b.positionX ?? 50);
    setBPosY(b.positionY ?? 50);
    setBCta(b.ctaText || "");
    setBUrl(b.ctaUrl || "");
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
    setBSortOrder(String(banners.length + 1));
    setBIsActive(true);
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
    await fetch("/api/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        section: "testimonial",
        embedUrl: tUrl || null,
        authorName: tAuthor,
        authorRole: tRole || null,
        quote: tQuote || null,
        thumbnailUrl: tThumb || null,
        sortOrder: testimonials.length + 1,
      }),
    });
    setTUrl("");
    setTAuthor("");
    setTRole("");
    setTQuote("");
    setTThumb("");
    await refresh();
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
                <ImageUploader
                  value={bImg}
                  onChange={setBImg}
                  folder="banners"
                  mediaType="any"
                  maxSizeMb={10}
                  placeholder="Upload hero banner image or video (max 10MB) or paste URL"
                />
                {bImg && (
                  <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-semibold">Live Frame Preview</Label>
                      <span className="text-[11px] text-muted-foreground">
                        Click frame or use presets
                      </span>
                    </div>

                    <div
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const nextX = Math.round(((e.clientX - rect.left) / rect.width) * 100);
                        const nextY = Math.round(((e.clientY - rect.top) / rect.height) * 100);
                        setBPosX(Math.min(100, Math.max(0, nextX)));
                        setBPosY(Math.min(100, Math.max(0, nextY)));
                      }}
                      title="Click anywhere to set focal point"
                      className="relative rounded-xl overflow-hidden border border-border bg-black/5 aspect-[3/1] max-h-48 cursor-crosshair group"
                    >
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
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow"
                        style={{ left: `${bPosX}%`, top: `${bPosY}%` }}
                      />
                      {/* Position Badge overlay */}
                      <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/75 text-white text-[10px] font-mono">
                        {bPosX}% X, {bPosY}% Y
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-medium">
                          <span>Horizontal (X)</span>
                          <span className="font-mono text-muted-foreground">{bPosX}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={bPosX}
                          onChange={(e) => setBPosX(Number(e.target.value))}
                          className="w-full accent-primary"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-medium">
                          <span>Vertical (Y)</span>
                          <span className="font-mono text-muted-foreground">{bPosY}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={bPosY}
                          onChange={(e) => setBPosY(Number(e.target.value))}
                          className="w-full accent-primary"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-muted-foreground">
                        One-Click Focal Presets (Purifier Framing)
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {HERO_FOCAL_PRESETS.map((preset) => {
                          const isSelected = bPosX === preset.x && bPosY === preset.y;
                          return (
                            <Button
                              key={preset.label}
                              type="button"
                              size="xs"
                              variant={isSelected ? "default" : "outline"}
                              title={preset.hint}
                              onClick={() => {
                                setBPosX(preset.x);
                                setBPosY(preset.y);
                              }}
                            >
                              {preset.label}
                            </Button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="CTA Label" value={bCta} onChange={(e) => setBCta(e.target.value)} />
                  <Input placeholder="CTA Link (/shop)" value={bUrl} onChange={(e) => setBUrl(e.target.value)} />
                </div>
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
                        className="h-12 w-20 rounded-lg object-cover border border-border"
                        style={{
                          objectPosition: `${b.positionX ?? 50}% ${b.positionY ?? 50}%`,
                        }}
                      />
                    ) : (
                      <img
                        src={b.imageUrl}
                        alt={b.title}
                        className="h-12 w-20 rounded-lg object-cover border border-border"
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
                        {b.ctaUrl} · {b.positionX ?? 50}% X, {b.positionY ?? 50}% Y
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
            <CardHeader><CardTitle className="text-base">Add Reel / Short / Text Review</CardTitle></CardHeader>
            <CardContent>
              <form onSubmit={addTestimonial} className="space-y-3">
                <ImageUploader
                  value={tUrl}
                  onChange={setTUrl}
                  folder="reels"
                  mediaType="video"
                  buttonLabel="Upload Video"
                  placeholder="YouTube Shorts / Instagram Reel URL, or upload MP4/WebM video (max 50MB)"
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input required placeholder="Customer Name" value={tAuthor} onChange={(e) => setTAuthor(e.target.value)} />
                  <Input placeholder="City / Purifier Owned" value={tRole} onChange={(e) => setTRole(e.target.value)} />
                </div>
                <Textarea placeholder="Customer quote..." value={tQuote} onChange={(e) => setTQuote(e.target.value)} />
                <ImageUploader value={tThumb} onChange={setTThumb} folder="testimonials" placeholder="Thumbnail URL (optional)" />
                <Button type="submit" className="gap-1"><Plus className="size-4" /> Add Testimonial</Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Published Reels & Reviews</CardTitle></CardHeader>
            <CardContent className="space-y-2.5">
              {testimonials.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="aqua">{t.platform}</Badge>
                      <span className="font-semibold">{t.authorName}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-1">{t.embedUrl || t.quote}</p>
                  </div>
                  <Button variant="ghost" size="icon-xs" onClick={() => del("testimonial", t.id)}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))}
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
