"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BadgePercent,
  BarChart3,
  Boxes,
  ExternalLink,
  FolderTree,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import { cn } from "@aquacare/ui/lib/utils";
import { Button } from "@aquacare/ui/components/ui/button";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";

interface AdminShellProps {
  user?: {
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "CUSTOMER";
  } | null;
  userSlot?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_GROUPS = [
  {
    label: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, adminOnly: false },
      { href: "/reports", label: "Reports & Analytics", icon: BarChart3, adminOnly: false },
    ],
  },
  {
    label: "Catalog & Stock",
    items: [
      { href: "/products", label: "Products", icon: Package, adminOnly: false },
      { href: "/brands", label: "Brands", icon: Award, adminOnly: false },
      { href: "/categories", label: "Categories & Filters", icon: FolderTree, adminOnly: false },
      { href: "/inventory", label: "Inventory & Ledger", icon: Boxes, adminOnly: false },
      { href: "/pricing", label: "Central Pricing", icon: IndianRupee, adminOnly: false },
    ],
  },
  {
    label: "Sales & Promotions",
    items: [
      { href: "/orders", label: "Orders & Invoices", icon: ShoppingBag, adminOnly: false },
      { href: "/offers", label: "Offers & Coupons", icon: BadgePercent, adminOnly: false },
      { href: "/customers", label: "Customers", icon: Users, adminOnly: false },
    ],
  },
  {
    label: "Content & Growth",
    items: [
      { href: "/cms", label: "CMS, Banners & Reels", icon: Sparkles, adminOnly: false },
      { href: "/reviews", label: "Reviews Moderation", icon: Star, adminOnly: false },
      { href: "/messages", label: "Contact Inbox", icon: MessageSquare, adminOnly: false },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/settings", label: "Site Settings", icon: Settings, adminOnly: true },
    ],
  },
];

function SidebarNavList({
  pathname,
  userRole,
  onNavigate,
}: {
  pathname: string | null;
  userRole?: "ADMIN" | "CUSTOMER";
  onNavigate: () => void;
}) {
  return (
    <>
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter(
          (item) => !item.adminOnly || !userRole || userRole === "ADMIN"
        );
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.label} className="space-y-1">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {group.label}
            </p>
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = pathname
                ? item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`)
                : false;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-foreground/80 hover:bg-secondary hover:text-primary"
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        );
      })}
    </>
  );
}

function ActiveSidebarNav({
  userRole,
  onNavigate,
}: {
  userRole?: "ADMIN" | "CUSTOMER";
  onNavigate: () => void;
}) {
  const pathname = usePathname();
  return <SidebarNavList pathname={pathname} userRole={userRole} onNavigate={onNavigate} />;
}

export function AdminShell({ user, userSlot, children }: AdminShellProps) {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const webUrl = process.env.NEXT_PUBLIC_WEB_URL || "http://localhost:3000";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-sidebar-border">
        <Link href="/" className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="AquaCare Admin"
            className="h-9 w-auto object-contain"
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 hover:bg-muted"
          aria-label="Close navigation"
        >
          <X className="size-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <React.Suspense
          fallback={
            <SidebarNavList
              pathname={null}
              userRole={user?.role}
              onNavigate={() => setMobileOpen(false)}
            />
          }
        >
          <ActiveSidebarNav userRole={user?.role} onNavigate={() => setMobileOpen(false)} />
        </React.Suspense>
      </nav>

      <div className="border-t border-sidebar-border p-3 space-y-2.5">
        {userSlot ? (
          userSlot
        ) : user ? (
          <div className="flex items-center justify-between rounded-xl bg-secondary/70 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">{user.name}</p>
              <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
            </div>
            <Badge variant={user.role === "ADMIN" ? "default" : "aqua"}>{user.role}</Badge>
          </div>
        ) : (
          <div className="flex items-center justify-between rounded-xl bg-secondary/70 px-3 py-2">
            <div className="space-y-1.5 flex-1 pr-2">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2.5 w-32" />
            </div>
            <Skeleton className="h-5 w-12 rounded-full" />
          </div>
        )}
        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          className="w-full justify-start gap-2 rounded-xl"
        >
          <LogOut className="size-4" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-foreground/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 sm:px-6 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl border border-border p-2 hover:bg-muted"
              aria-label="Open navigation"
            >
              <Menu className="size-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">
                Aqua Care Hi-Tech Systems
              </p>
              <p className="text-xs text-muted-foreground">
                Water Purifiers E-Commerce Operations Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <a
              href={webUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              <span>Public Store</span>
              <ExternalLink className="size-3.5" />
            </a>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
