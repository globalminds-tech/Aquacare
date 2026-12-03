"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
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
  PanelLeftClose,
  PanelLeftOpen,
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

interface AdminShellProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: "ADMIN" | "CUSTOMER";
  };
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
      { href: "/messages", label: "Contact & Newsletter", icon: MessageSquare, adminOnly: false },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/users", label: "Admins & Audit Logs", icon: Activity, adminOnly: true },
      { href: "/settings", label: "Site Settings", icon: Settings, adminOnly: true },
    ],
  },
];

const SIDEBAR_STORAGE_KEY = "aquacare_admin_sidebar_collapsed";
const SIDEBAR_EVENT = "aquacare-admin-sidebar-change";

function subscribeSidebarState(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_EVENT, callback);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getSidebarServerSnapshot(): boolean {
  return false;
}

export function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const collapsed = React.useSyncExternalStore(
    subscribeSidebarState,
    getSidebarSnapshot,
    getSidebarServerSnapshot
  );

  function toggleCollapsed() {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "0" : "1");
      window.dispatchEvent(new Event(SIDEBAR_EVENT));
    } catch {
      // Ignore storage access errors
    }
  }

  const webUrl = process.env.NEXT_PUBLIC_WEB_URL || "http://localhost:3000";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  function renderSidebar(isCollapsed: boolean) {
    return (
      <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border">
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-sidebar-border",
            isCollapsed ? "justify-center gap-1 px-1.5" : "justify-between gap-2 px-3.5"
          )}
        >
          <Link
            href="/"
            className="flex items-center gap-2 min-w-0"
            title="AquaCare Admin"
          >
            {isCollapsed ? (
              <img
                src="/icon.png"
                alt="AquaCare Admin"
                className="size-7 rounded-md object-contain shrink-0"
              />
            ) : (
              <img
                src="/logo.png"
                alt="AquaCare Admin"
                className="h-9 w-auto object-contain"
              />
            )}
          </Link>

          <button
            type="button"
            onClick={toggleCollapsed}
            className={cn(
              "hidden lg:inline-flex items-center justify-center rounded-lg border border-border/80 bg-white/90 text-foreground/75 hover:bg-secondary hover:text-primary transition-colors shrink-0",
              isCollapsed ? "size-7" : "size-8"
            )}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="size-4" />
            ) : (
              <PanelLeftClose className="size-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden rounded-lg p-1.5 hover:bg-muted"
            aria-label="Close navigation"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className={cn("flex-1 overflow-y-auto py-4", isCollapsed ? "px-2 space-y-3" : "px-3 space-y-5")}>
          {NAV_GROUPS.map((group, groupIndex) => {
            const visibleItems = group.items.filter(
              (item) => !item.adminOnly || user.role === "ADMIN"
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.label} className="space-y-1">
                {isCollapsed ? (
                  groupIndex > 0 && <div className="mx-2 my-1.5 border-t border-sidebar-border/70" />
                ) : (
                  <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {group.label}
                  </p>
                )}
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/"
                      ? pathname === "/"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      title={isCollapsed ? item.label : undefined}
                      aria-label={item.label}
                      className={cn(
                        "flex items-center rounded-xl text-sm font-medium transition-colors",
                        isCollapsed ? "justify-center h-10 w-10 mx-auto px-0" : "gap-2.5 px-3 py-2",
                        active
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-foreground/80 hover:bg-secondary hover:text-primary"
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className={cn("border-t border-sidebar-border space-y-2.5", isCollapsed ? "p-2" : "p-3")}>
          {isCollapsed ? (
            <>
              <div
                title={`${user.name} (${user.email}) — ${user.role}`}
                className="mx-auto flex size-9 items-center justify-center rounded-full bg-secondary text-xs font-bold text-primary"
              >
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={handleLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="mx-auto flex size-9 rounded-xl"
              >
                <LogOut className="size-4" />
              </Button>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between rounded-xl bg-secondary/70 px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-foreground">{user.name}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
                </div>
                <Badge variant={user.role === "ADMIN" ? "default" : "aqua"}>{user.role}</Badge>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="w-full justify-start gap-2 rounded-xl"
              >
                <LogOut className="size-4" />
                Sign Out
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden lg:block shrink-0 sticky top-0 h-screen transition-[width] duration-200",
          collapsed ? "w-[76px]" : "w-64"
        )}
      >
        {renderSidebar(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-foreground/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{renderSidebar(false)}</div>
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
