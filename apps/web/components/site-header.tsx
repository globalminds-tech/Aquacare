"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Heart,
  Menu,
  Search,
  ShoppingCart,
  User,
  X,
} from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { useStorefront } from "@/components/storefront-context";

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

function InstagramIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Products" },
  { href: "/brands", label: "Brands" },
  { href: "/offers", label: "Offers" },
  { href: "/shop?category=spares-pumps", label: "Spares" },
  { href: "/about", label: "About Us" },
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
        className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${active
          ? "bg-primary text-white shadow-xs"
          : "text-foreground/85 hover:bg-secondary hover:text-primary"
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

export function SiteHeader({
  customer,
  company,
  announcement,
}: {
  customer: { id: string; name: string; email: string } | null;
  company?: Record<string, string>;
  announcement?: string;
}) {
  void announcement;
  const router = useRouter();
  const { cartCount, wishlistIds } = useStorefront();
  const instagramUrl = company?.instagramUrl?.trim() || "https://www.instagram.com/";
  const facebookUrl = company?.facebookUrl?.trim() || "https://www.facebook.com/";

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
      {/* Main Sticky Header */}
      <div className="bg-white/95 backdrop-blur border-b border-border shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between gap-3">
          {/* Mobile menu button + Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-border p-2 hover:bg-secondary"
              aria-label="Open menu"
            >
              <Menu className="size-5 text-foreground" />
            </button>
            <Link href="/" className="flex items-center">
              <img
                src="/logo.png"
                alt="AquaCareShop.com"
                className="h-12 sm:h-16 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-1" aria-label="Main navigation">
            <React.Suspense fallback={<>{renderDesktopNav(null)}</>}>
              <ActiveDesktopNav />
            </React.Suspense>
            <div className="ml-1 flex items-center gap-1.5 border-l border-border/80 pl-2.5">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="AquaCare on Instagram"
                title="Instagram"
                className="inline-flex size-8 items-center justify-center rounded-full border border-border/70 bg-muted/40 text-[#E1306C] hover:border-[#E1306C]/40 hover:bg-[#E1306C]/10 transition-colors"
              >
                <InstagramIcon />
              </a>
              <a
                href={facebookUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="AquaCare on Facebook"
                title="Facebook"
                className="inline-flex size-8 items-center justify-center rounded-full border border-border/70 bg-muted/40 text-[#1877F2] hover:border-[#1877F2]/40 hover:bg-[#1877F2]/10 transition-colors"
              >
                <FacebookIcon />
              </a>
            </div>
          </nav>

          {/* Search Bar with Live Suggestions */}
          <div className="relative flex-1 max-w-[220px] lg:max-w-[240px] hidden md:block">
            <form onSubmit={onSearchSubmit} className="relative">
              <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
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
                placeholder="Search purifiers, filters..."
                className="h-8 w-full rounded-full border border-input bg-muted/60 pl-8 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:bg-white focus:outline-none focus:ring-3 focus:ring-primary/15"
              />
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
                      <img src={p.imageUrl} alt={p.name} className="h-9 w-10 rounded-lg object-cover shrink-0" />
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

          {/* Action Icons */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative rounded-full p-2 text-foreground/80 hover:bg-secondary hover:text-primary transition-colors"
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
              className="relative rounded-full p-2 text-foreground/80 hover:bg-secondary hover:text-primary transition-colors"
            >
              <ShoppingCart className="size-5" />
              <span className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                {cartCount}
              </span>
            </Link>

            <Link
              href={customer ? "/account" : "/login"}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
            >
              <User className="size-4" />
              <span className="hidden sm:inline">
                {customer ? customer.name.split(" ")[0] : "Login"}
              </span>
            </Link>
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
              className="h-9 w-full rounded-full border border-input bg-muted/60 pl-9 pr-4 text-sm"
            />
          </form>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-foreground/45 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <img src="/logo.png" alt="AquaCareShop.com" className="h-9 w-auto object-contain" />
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
              <p>Call / WhatsApp: {company?.phonePrimary || "+91-7810002366"}</p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
