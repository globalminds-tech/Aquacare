import Link from "next/link";
import { prisma, formatINR } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { AdminDashboardSkeleton, AdminPageShell } from "@/components/admin/admin-page-shell";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

function computeSinceDate(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function ReportsContent({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  await requireStaffOrAdmin();
  const sp = await searchParams;
  const parsedDays = Number(sp.days);
  const days = Number.isFinite(parsedDays)
    ? Math.min(365, Math.max(7, Math.round(parsedDays)))
    : 30;
  const since = computeSinceDate(days);

  const [orders, inventory, customersCount] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.inventoryItem.findMany({
      include: { product: { select: { costPrice: true } } },
    }),
    prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: since } } }),
  ]);

  const completedOrders = orders.filter(
    (o) =>
      o.status !== "CANCELLED" &&
      o.status !== "RETURNED" &&
      o.status !== "REFUNDED" &&
      o.paymentStatus !== "FAILED" &&
      o.paymentStatus !== "REFUNDED"
  );
  const grossSales = completedOrders.reduce((s, o) => s + Number(o.grandTotal), 0);
  const totalGst = completedOrders.reduce((s, o) => s + Number(o.gstTotal), 0);
  const totalDiscounts = completedOrders.reduce((s, o) => s + Number(o.couponDiscount), 0);
  const costValuation = inventory.reduce((s, i) => s + i.currentStock * Number(i.product.costPrice), 0);

  return (
    <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Business Reports (Last {days} Days)</h1>
            <p className="text-sm text-muted-foreground">Sales, GST tax summary, inventory valuation &amp; customer growth.</p>
          </div>
          <div className="flex gap-2">
            {[7, 30, 90, 365].map((d) => (
              <Link
                key={d}
                href={`/reports?days=${d}`}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold border ${
                  days === d ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
                }`}
              >
                {d}d
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader><CardTitle className="text-sm text-muted-foreground">Gross Sales ({days}d)</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold text-primary">{formatINR(grossSales)}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm text-muted-foreground">Collected GST</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{formatINR(totalGst)}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm text-muted-foreground">Inventory Cost Valuation</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold text-success">{formatINR(costValuation)}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm text-muted-foreground">New Customers / Discounts</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{customersCount} / {formatINR(totalDiscounts)}</p></CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">GST Tax &amp; Order Breakdown ({completedOrders.length})</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2.5 px-2">Order #</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2">Taxable Value</th>
                  <th className="py-2.5 px-2">GST</th>
                  <th className="py-2.5 px-2">Grand Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {completedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-xs text-muted-foreground">
                      No completed orders in the last {days} days.
                    </td>
                  </tr>
                ) : (
                  completedOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-secondary/30">
                      <td className="py-2.5 px-2 font-mono font-semibold">
                        <Link href={`/orders/${o.id}`} className="text-primary hover:underline">
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="py-2.5 px-2">
                        <Badge variant={o.status === "DELIVERED" ? "success" : "aqua"}>{o.status}</Badge>
                      </td>
                      <td className="py-2.5 px-2">{formatINR(Number(o.grandTotal) - Number(o.gstTotal))}</td>
                      <td className="py-2.5 px-2">{formatINR(o.gstTotal)}</td>
                      <td className="py-2.5 px-2 font-bold">{formatINR(o.grandTotal)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
  );
}

export default function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  return (
    <AdminPageShell skeleton={<AdminDashboardSkeleton />}>
      <ReportsContent searchParams={searchParams} />
    </AdminPageShell>
  );
}
