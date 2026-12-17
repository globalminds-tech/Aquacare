"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { useStorefront } from "@/components/storefront-context";
import {
  DEFAULT_FACEBOOK_URL,
  DEFAULT_INSTAGRAM_URL,
  resolveSocialUrl,
} from "@/lib/social";

type SearchResult = {
  products: Array<{
    id: string;
    name: string;
    slug: string;
    sellingPrice: number;
    brand: { name: string };
    imageUrl: string;
  }>;
  brands: Array<{ name: string; slug: string }>;
  categories: Array<{ name: string; slug: string }>;
};

function InstagramIcon({ className = "size-4.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="ig-header-grad" cx="30%" cy="107%" r="150%">
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect width="22" height="22" x="1" y="1" rx="6" fill="url(#ig-header-grad)" />
      <rect width="12.5" height="12.5" x="5.75" y="5.75" rx="3.5" fill="none" stroke="#fff" strokeWidth="1.75" />
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="#fff" strokeWidth="1.75" />
      <circle cx="15.8" cy="8.2" r="1.05" fill="#fff" />
    </svg>
  );
}

function FacebookIcon({ className = "size-4.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#0866FF" />
      <path
        fill="#fff"
        d="M15.12 15.42l.49-3.17h-3.04v-2.06c0-.87.43-1.71 1.79-1.71h1.38V5.78s-1.25-.21-2.45-.21c-2.5 0-4.13 1.51-4.13 4.26v2.42H6.38v3.17h2.78v7.67a11.1 11.1 0 0 0 3.41 0v-7.67h2.55z"
      />
    </svg>
  );
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Products" },
  { href: "/brands", label: "Brands" },
  { href: "/offers", label: "Offers" },
  { href: "/shop?category=spares-pumps", label: "Spares" },
  { href: "/contact", label: "Contact Us" },
];

function renderDesktopNav(pathname: string | null, categoryParam: string | null = null) {
  return NAV_LINKS.map((link) => {
    const active = pathname
      ? link.href === "/"
        ? pathname === "/"
        : link.href === "/shop?category=spares-pumps"
          ? pathname === "/shop" && categoryParam === "spares-pumps"
          : link.href === "/shop"
            ? pathname.startsWith("/shop") && categoryParam !== "spares-pumps"
            : pathname.startsWith(link.href)
      : false;
    return (
      <Link
        key={link.href}
        href={link.href}
        className={`whitespace-nowrap rounded-full px-2.5 2xl:px-3.5 py-1.5 text-[13px] 2xl:text-sm font-semibold transition-colors ${active
          ? "bg-primary text-white shadow-xs"
          : "text-foreground/90 hover:bg-white/80 hover:text-primary"
          }`}
      >
        {link.label}
      </Link>
    );
  });
}

function ActiveDesktopNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return <>{renderDesktopNav(pathname, searchParams.get("category"))}</>;
}

const ANNOUNCEMENT_SLIDES = [
  { text: "4 Lakhs+ People Trusted AquaCare", ctaLabel: "Shop Now", ctaHref: "/shop" },
  { text: "Free Delivery & Installation on Water Purifiers", ctaLabel: "Explore Products", ctaHref: "/shop" },
  { text: "20+ Years Experience · 4 Branches Across Chennai", ctaLabel: "Contact Us", ctaHref: "/contact" },
  { text: "Save Big on RO, UV & Alkaline Flash Deals", ctaLabel: "View Offers", ctaHref: "/offers" },
];

export function SiteHeader({
  customer,
  company,
  announcement,
}: {
  customer: { id: string; name: string; email: string } | null;
  company?: Record<string, string>;
  announcement?: string;
}) {
  const router = useRouter();
  const { cartCount, wishlistIds } = useStorefront();
  const instagramUrl = resolveSocialUrl(company?.instagramUrl, DEFAULT_INSTAGRAM_URL);
  const facebookUrl = resolveSocialUrl(company?.facebookUrl, DEFAULT_FACEBOOK_URL);

  const slides = React.useMemo(() => {
    const custom = announcement?.trim();
    if (custom) {
      return [{ text: custom, ctaLabel: "Shop Now", ctaHref: "/shop" }, ...ANNOUNCEMENT_SLIDES];
    }
    return ANNOUNCEMENT_SLIDES;
  }, [announcement]);

  const [announcementIdx, setAnnouncementIdx] = React.useState(0);
  const [announcementPaused, setAnnouncementPaused] = React.useState(false);

  React.useEffect(() => {
    if (announcementPaused || slides.length <= 1) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = window.setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % slides.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [announcementPaused, slides.length]);

  const activeSlide = slides[announcementIdx % slides.length] ?? ANNOUNCEMENT_SLIDES[0]!;

  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchResult | null>(null);
  const [searchFocused, setSearchFocused] = React.useState(false);

  React.useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      if (res.ok) setResults(await res.json());
    }, 220);
    return () => clearTimeout(timer);
  }, [query]);

  function onSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSearchFocused(false);
    if (query.trim()) {
      router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
    } else {
      router.push("/shop");
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full">
      {/* Top Announcement Bar */}
      <div
        onMouseEnter={() => setAnnouncementPaused(true)}
        onMouseLeave={() => setAnnouncementPaused(false)}
        className="w-full bg-gradient-to-b from-[#01127e] via-[#0a1a9e] to-[#0284c7] text-white border-b border-white/15"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-6 sm:h-[26px] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() =>
              setAnnouncementIdx((prev) => (prev - 1 + slides.length) % slides.length)
            }
            aria-label="Previous announcement"
            className="p-0.5 text-white/80 hover:text-white transition-colors shrink-0"
          >
            <ChevronLeft className="size-3" />
          </button>

          <p className="text-[10px] sm:text-[11px] leading-none font-medium tracking-wide text-center truncate">
            <span>{activeSlide.text}</span>
            <span className="mx-2 text-white/50">|</span>
            <Link
              href={activeSlide.ctaHref}
              className="font-semibold underline underline-offset-2 hover:text-sky-200 transition-colors"
            >
              {activeSlide.ctaLabel}
            </Link>
          </p>

          <button
            type="button"
            onClick={() => setAnnouncementIdx((prev) => (prev + 1) % slides.length)}
            aria-label="Next announcement"
            className="p-0.5 text-white/80 hover:text-white transition-colors shrink-0"
          >
            <ChevronRight className="size-3" />
          </button>
        </div>
      </div>

      {/* Main Sticky Header */}
      <div className="bg-gradient-to-b from-[#ffffff] via-[#e7f4ff] to-[#cde9ff] backdrop-blur border-b border-sky-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between gap-3 xl:gap-4">
          {/* Mobile / Tablet menu button + Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="xl:hidden rounded-xl border border-sky-200/80 bg-white/80 p-2 hover:bg-white"
              aria-label="Open menu"
            >
              <Menu className="size-5 text-foreground" />
            </button>
            <Link href="/" className="flex items-center">
              <Image
                src="/logo.png"
                alt="AquaCareShop.com"
                width={180}
                height={64}
                sizes="(max-width: 640px) 135px, 180px"
                loading="eager"
                className="h-12 sm:h-16 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center justify-center gap-1 2xl:gap-1.5 shrink-0" aria-label="Main navigation">
            <React.Suspense fallback={<>{renderDesktopNav(null)}</>}>
              <ActiveDesktopNav />
            </React.Suspense>
          </nav>

          {/* Right Utilities: Search + Social + Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            {/* Search Bar with Live Suggestions */}
            <div className="relative hidden md:block w-[132px] lg:w-[144px]">
              <form
                onSubmit={onSearchSubmit}
                className="group relative flex items-center h-8 w-full rounded-full border border-sky-200/90 bg-white/95 shadow-xs transition-all hover:border-primary/40 hover:bg-white focus-within:border-primary/70 focus-within:bg-white focus-within:ring-3 focus-within:ring-primary/15"
              >
                <Search className="pointer-events-none ml-3 size-3.5 text-primary/70 group-focus-within:text-primary shrink-0 transition-colors" />
                <input
                  type="search"
                  value={query}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => {
                    const v = e.target.value;
                    setQuery(v);
                    if (v.trim().length < 2) setResults(null);
                  }}
                  placeholder="Search"
                  className="h-full w-full min-w-0 bg-transparent pl-2 pr-3 text-xs text-foreground placeholder:text-muted-foreground/90 focus:outline-none appearance-none [&::-webkit-search-cancel-button]:hidden"
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      setQuery("");
                      setResults(null);
                    }}
                    aria-label="Clear search"
                    className="mr-1.5 inline-flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-sky-100 hover:text-primary transition-colors shrink-0"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </form>

              {searchFocused && results && (results.products.length > 0 || results.brands.length > 0) && (
                <div className="absolute right-0 top-10 w-80 z-50 rounded-2xl border border-border bg-white p-3 shadow-xl space-y-2">
                  {results.brands.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pb-2 border-b border-border">
                      {results.brands.map((b) => (
                        <Link
                          key={b.slug}
                          href={`/brands/${b.slug}`}
                          className="rounded-full bg-secondary px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary hover:text-white"
                        >
                          Brand: {b.name}
                        </Link>
                      ))}
                    </div>
                  )}
                  {results.products.map((p) => (
                    <Link
                      key={p.id}
                      href={`/products/${p.slug}`}
                      className="flex items-center justify-between gap-3 rounded-xl p-2 hover:bg-secondary/70"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Image
                          src={p.imageUrl}
                          alt={p.name}
                          width={40}
                          height={36}
                          unoptimized={p.imageUrl.startsWith("data:") || p.imageUrl.endsWith(".svg")}
                          className="h-9 w-10 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-foreground">{p.name}</p>
                          <p className="text-[11px] text-muted-foreground">{p.brand.name}</p>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-primary shrink-0">
                        {formatINR(p.sellingPrice)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden xl:flex items-center gap-1.5">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="AquaCare on Instagram"
                title="Instagram"
                className="inline-flex size-7 items-center justify-center transition-transform hover:scale-110"
              >
                <InstagramIcon className="size-5.5" />
              </a>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="AquaCare on Facebook"
                title="Facebook"
                className="inline-flex size-7 items-center justify-center transition-transform hover:scale-110"
              >
                <FacebookIcon className="size-5.5" />
              </a>
            </div>

            <span className="hidden xl:block h-5 w-px bg-sky-200/90" aria-hidden="true" />

            {/* Action Icons */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Link
                href="/wishlist"
                aria-label="Wishlist"
                className="relative rounded-full p-2 text-foreground/85 hover:bg-white/80 hover:text-primary transition-colors"
              >
                <Heart className="size-5" />
                {wishlistIds.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-white">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>

              <Link
                href="/cart"
                aria-label="Shopping Cart"
                className="relative rounded-full p-2 text-foreground/85 hover:bg-white/80 hover:text-primary transition-colors"
              >
                <ShoppingCart className="size-5" />
                <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              </Link>

              <Link
                href={customer ? "/account" : "/login"}
                title={customer ? customer.name : "Login"}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/80 bg-white/90 px-3 h-8 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors shadow-2xs shrink-0"
              >
                <User className="size-4 shrink-0" />
                <span className="hidden sm:inline-block max-w-[96px] truncate">
                  {customer ? customer.name.split(" ")[0] : "Login"}
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* Mobile Search Strip */}
        <div className="md:hidden px-4 pb-2.5">
          <form onSubmit={onSearchSubmit} className="relative">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search water purifiers & spares..."
              className="h-9 w-full rounded-full border border-sky-200/90 bg-white/90 pl-9 pr-4 text-sm focus:border-primary focus:bg-white focus:outline-none"
            />
          </form>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex">
          <div className="fixed inset-0 bg-foreground/45 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <Image
                src="/logo.png"
                alt="AquaCareShop.com"
                width={140}
                height={50}
                className="h-9 w-auto object-contain"
              />
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X className="size-5" />
              </button>
            </div>
            <nav className="flex-1 py-4 space-y-1.5">
              {NAV_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary hover:text-primary"
                >
                  {l.label}
                </Link>
              ))}
              <Link
                href="/track-order"
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3.5 py-2.5 text-sm font-semibold text-foreground hover:bg-secondary hover:text-primary"
              >
                Track Order
              </Link>
            </nav>
            <div className="border-t border-border pt-4 text-xs text-muted-foreground space-y-2.5">
              <div className="flex items-center gap-2">
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="AquaCare on Instagram"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-semibold text-[#E1306C] hover:bg-[#E1306C]/10"
                >
                  <InstagramIcon className="size-3.5" />
                  <span>Instagram</span>
                </a>
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="AquaCare on Facebook"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-semibold text-[#1877F2] hover:bg-[#1877F2]/10"
                >
                  <FacebookIcon className="size-3.5" />
                  <span>Facebook</span>
                </a>
              </div>
              <p className="font-semibold text-foreground">Need Expert Help?</p>
              <p>Call / WhatsApp: {company?.phonePrimary || "+91-6383321623"}</p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
