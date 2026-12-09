import Link from "next/link";
import {
  AlertTriangle,
  Clock,
  Eye,
  IndianRupee,
  MessageSquare,
  PackageX,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { prisma, formatINR, formatViewCount } from "@aquacare/db";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { AdminDashboardSkeleton, AdminPageShell } from "@/components/admin/admin-page-shell";
import { DashboardCharts } from "@/components/admin/dashboard-charts";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function DashboardBody() {
  await requireStaffOrAdmin();
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const thirtyDaysStartKey = new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const in3Days = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  const [
    orders,
    newCustomersCount,
    products,
    inventoryItems,
    unreadMessagesCount,
    expiringOffersCount,
    recentLogs,
    dailyViewsRaw,
  ] = await Promise.all([
    prisma.order.findMany({
      include: {
        user: { select: { name: true, email: true } },
        items: {
          include: {
            product: {
              select: {
                brand: { select: { name: true } },
                category: { select: { name: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.count({
      where: { role: "CUSTOMER", createdAt: { gte: thirtyDaysAgo } },
    }),
    prisma.product.findMany({
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        viewCount: true,
        unitsSoldCount: true,
        sellingPrice: true,
        brand: { select: { name: true } },
      },
    }),
    prisma.inventoryItem.findMany({
      include: { product: { select: { id: true, name: true, sku: true } } },
    }),
    prisma.contactMessage.count({ where: { status: "NEW" } }),
    prisma.offer.count({
      where: { isActive: true, endsAt: { gte: now, lte: in3Days } },
    }),
    prisma.auditLog.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 8,
    }),
    prisma.productView.groupBy({
      by: ["viewDate"],
      where: { viewDate: { gte: thirtyDaysStartKey } },
      _count: { _all: true },
    }),
  ]);

  const validOrders = orders.filter(
    (o) =>
      o.status !== "CANCELLED" &&
      o.status !== "RETURNED" &&
      o.status !== "REFUNDED" &&
      o.paymentStatus !== "FAILED" &&
      o.paymentStatus !== "REFUNDED"
  );
  const revenueToday = validOrders
    .filter((o) => o.createdAt >= startOfDay)
    .reduce((sum, o) => sum + Number(o.grandTotal), 0);
  const revenueWeek = validOrders
    .filter((o) => o.createdAt >= sevenDaysAgo)
    .reduce((sum, o) => sum + Number(o.grandTotal), 0);
  const revenueMonth = validOrders
    .filter((o) => o.createdAt >= thirtyDaysAgo)
    .reduce((sum, o) => sum + Number(o.grandTotal), 0);

  const pendingOrdersCount = orders.filter((o) => o.status === "PENDING").length;
  const failedPaymentsCount = orders.filter((o) => o.paymentStatus === "FAILED").length;
  const pendingPaymentsCount = orders.filter(
    (o) => o.paymentStatus === "PENDING" && o.status !== "CANCELLED"
  ).length;
  const avgOrderValue =
    validOrders.length > 0
      ? Math.round(
          validOrders.reduce((s, o) => s + Number(o.grandTotal), 0) / validOrders.length
        )
      : 0;

  const totalViews = products.reduce((s, p) => s + p.viewCount, 0);
  const conversionRate =
    totalViews > 0 ? ((validOrders.length / totalViews) * 100).toFixed(2) : "0.00";

  const lowStockItems = inventoryItems.filter(
    (i) => i.currentStock - i.reservedStock > 0 && i.currentStock - i.reservedStock <= i.reorderLevel
  );
  const outOfStockItems = inventoryItems.filter(
    (i) => i.currentStock - i.reservedStock <= 0
  );

  // Build live 30-day chart series from Order & ProductView tables
  const viewsByDate = new Map(dailyViewsRaw.map((v) => [v.viewDate, v._count._all]));
  const dailyMap = new Map<
    string,
    { date: string; revenue: number; orders: number; views: number }
  >();
  for (let d = 29; d >= 0; d--) {
    const dt = new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    const isoKey = dt.toISOString().slice(0, 10);
    const label = dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
    dailyMap.set(isoKey, {
      date: label,
      revenue: 0,
      orders: 0,
      views: viewsByDate.get(isoKey) ?? 0,
    });
  }
  for (const o of validOrders) {
    const isoKey = o.createdAt.toISOString().slice(0, 10);
    const entry = dailyMap.get(isoKey);
    if (entry) {
      entry.revenue += Number(o.grandTotal);
      entry.orders += 1;
    }
  }
  const salesSeries = Array.from(dailyMap.values());

  const statusCounts = new Map<string, number>();
  for (const o of orders) {
    statusCounts.set(o.status, (statusCounts.get(o.status) || 0) + 1);
  }
  const statusSeries = Array.from(statusCounts.entries()).map(([status, count]) => ({
    status,
    count,
  }));

  const catRevMap = new Map<string, number>();
  const brandRevMap = new Map<string, number>();
  for (const o of validOrders) {
    for (const item of o.items) {
      const cName = item.product.category.name;
      const bName = item.product.brand.name;
      catRevMap.set(cName, (catRevMap.get(cName) || 0) + Number(item.lineTotal));
      brandRevMap.set(bName, (brandRevMap.get(bName) || 0) + Number(item.lineTotal));
    }
  }
  const categoryRevenue = Array.from(catRevMap.entries())
    .map(([name, revenue]) => ({ name, revenue }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);
  const brandRevenue = Array.from(brandRevMap.entries())
    .map(([name, revenue]) => ({ name, revenue }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  const topSelling = [...products]
    .sort((a, b) => b.unitsSoldCount - a.unitsSoldCount)
    .slice(0, 5);
  const mostViewed = [...products].sort((a, b) => b.viewCount - a.viewCount).slice(0, 5);

  return (
    <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Complete Site Monitoring
            </h1>
            <p className="text-sm text-muted-foreground">
              Live revenue, inventory alerts, top water purifiers & store activity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/products"
              className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover transition-colors"
            >
              + Manage Products
            </Link>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5 flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Revenue (30d / 7d / Today)</p>
                <p className="text-2xl font-bold text-foreground">{formatINR(revenueMonth)}</p>
                <p className="text-xs text-muted-foreground">
                  7d: <span className="font-semibold text-foreground">{formatINR(revenueWeek)}</span> · Today: <span className="font-semibold text-foreground">{formatINR(revenueToday)}</span>
                </p>
              </div>
              <div className="rounded-xl bg-secondary p-2.5 text-primary">
                <IndianRupee className="size-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Orders & AOV</p>
                <p className="text-2xl font-bold text-foreground">{orders.length}</p>
                <p className="text-xs text-muted-foreground">
                  Pending: <span className="font-semibold text-amber-600">{pendingOrdersCount}</span> · AOV: <span className="font-semibold text-foreground">{formatINR(avgOrderValue)}</span>
                </p>
              </div>
              <div className="rounded-xl bg-sky-50 p-2.5 text-accent">
                <ShoppingBag className="size-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">Total Product Views</p>
                <p className="text-2xl font-bold text-foreground">{formatViewCount(totalViews)}</p>
                <p className="text-xs text-muted-foreground">
                  Conversion Rate: <span className="font-semibold text-success">{conversionRate}%</span>
                </p>
              </div>
              <div className="rounded-xl bg-emerald-50 p-2.5 text-success">
                <Eye className="size-5" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-start justify-between">
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">New Customers (30d)</p>
                <p className="text-2xl font-bold text-foreground">{newCustomersCount}</p>
                <p className="text-xs text-muted-foreground">
                  Catalog: <span className="font-semibold text-foreground">{products.length}</span> purifiers & spares
                </p>
              </div>
              <div className="rounded-xl bg-secondary p-2.5 text-primary">
                <Users className="size-5" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Operational Alerts */}
        <Card className="border-amber-200/80 bg-amber-50/40">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-600" />
              Live Store Alerts & Attention Needed
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Link href="/inventory?filter=out" className="rounded-xl border border-destructive/25 bg-card p-3 hover:border-destructive transition-colors">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Out of Stock</span>
                <PackageX className="size-4 text-destructive" />
              </div>
              <p className="mt-1 text-xl font-bold text-destructive">{outOfStockItems.length}</p>
            </Link>
            <Link href="/inventory?filter=low" className="rounded-xl border border-amber-200 bg-card p-3 hover:border-amber-400 transition-colors">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Low Stock</span>
                <AlertTriangle className="size-4 text-amber-600" />
              </div>
              <p className="mt-1 text-xl font-bold text-amber-700">{lowStockItems.length}</p>
            </Link>
            <Link href="/orders" className="rounded-xl border border-border bg-card p-3 hover:border-primary transition-colors">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Pending / Failed Pay</span>
                <Clock className="size-4 text-primary" />
              </div>
              <p className="mt-1 text-xl font-bold">{pendingPaymentsCount} / {failedPaymentsCount}</p>
            </Link>
            <Link href="/messages" className="rounded-xl border border-border bg-card p-3 hover:border-primary transition-colors">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>New Contact Msgs</span>
                <MessageSquare className="size-4 text-accent" />
              </div>
              <p className="mt-1 text-xl font-bold">{unreadMessagesCount}</p>
            </Link>
            <Link href="/offers" className="rounded-xl border border-border bg-card p-3 hover:border-primary transition-colors">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Expiring Offers (3d)</span>
                <TrendingUp className="size-4 text-success" />
              </div>
              <p className="mt-1 text-xl font-bold">{expiringOffersCount}</p>
            </Link>
          </CardContent>
        </Card>

        {/* Charts */}
        <DashboardCharts
          salesSeries={salesSeries}
          statusSeries={statusSeries}
          categoryRevenue={categoryRevenue}
          brandRevenue={brandRevenue}
        />

        {/* Top Selling & Most Viewed + Recent Orders & Audit Log */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Top-Selling Purifiers & Kits</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {topSelling.length === 0 ? (
                <p className="text-xs text-muted-foreground">No product sales recorded yet.</p>
              ) : (
                topSelling.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.brand.name} · SKU {p.sku}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <Badge variant="success">{p.unitsSoldCount} sold</Badge>
                      <p className="mt-1 text-xs font-medium text-muted-foreground">{formatINR(p.sellingPrice)}</p>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Most-Viewed Products</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {mostViewed.length === 0 ? (
                <p className="text-xs text-muted-foreground">No product views recorded yet.</p>
              ) : (
                mostViewed.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{p.name}</p>
                      <p className="text-xs text-muted-foreground">{p.brand.name} · SKU {p.sku}</p>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary shrink-0">
                      <Eye className="size-3.5" />
                      {formatViewCount(p.viewCount)}
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Orders</CardTitle>
              <Link href="/orders" className="text-xs font-semibold text-primary hover:underline">
                View all
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {orders.length === 0 ? (
                <p className="text-xs text-muted-foreground">No orders placed yet.</p>
              ) : (
                orders.slice(0, 6).map((o) => {
                  const addr = (o.shippingAddress || {}) as Record<string, string>;
                  const customerLabel = o.user?.name || addr.fullName || o.guestEmail || "Guest";
                  return (
                    <Link
                      key={o.id}
                      href={`/orders/${o.id}`}
                      className="flex items-center justify-between rounded-xl border border-border p-3 hover:bg-secondary/50 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-semibold font-mono">{o.orderNumber}</p>
                        <p className="text-xs text-muted-foreground">
                          {customerLabel} · {o.paymentMethod}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold">{formatINR(o.grandTotal)}</p>
                        <Badge
                          variant={
                            o.status === "DELIVERED"
                              ? "success"
                              : o.status === "CANCELLED" || o.status === "REFUNDED"
                              ? "destructive"
                              : o.status === "RETURNED"
                              ? "warning"
                              : "aqua"
                          }
                        >
                          {o.status}
                        </Badge>
                      </div>
                    </Link>
                  );
                })
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Admin Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {recentLogs.length === 0 ? (
                <p className="text-xs text-muted-foreground">No admin activity recorded yet.</p>
              ) : (
                recentLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">{log.action}</p>
                      <p className="truncate text-muted-foreground">
                        {log.entityType} {log.entityId ? `#${log.entityId.slice(0, 8)}` : ""} · {log.user?.name || "System"}
                      </p>
                    </div>
                    <span className="shrink-0 text-muted-foreground">
                      {log.createdAt.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <AdminPageShell skeleton={<AdminDashboardSkeleton />}>
      <DashboardBody />
    </AdminPageShell>
  );
}
