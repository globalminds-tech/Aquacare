import { Suspense } from "react";
import { prisma, formatINR } from "@aquacare/db";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { requireStaffOrAdmin } from "@/lib/auth";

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
  const user = await requireStaffOrAdmin();
  const sp = await searchParams;
  const days = Math.min(365, Math.max(7, Number(sp.days || 30)));
  const since = computeSinceDate(days);

  const [orders, inventory, customersCount] = await Promise.all([
    prisma.order.findMany({
      where: { createdAt: { gte: since } },
      include: { items: true },
    }),
    prisma.inventoryItem.findMany({
      include: { product: { select: { name: true, sku: true, costPrice: true, sellingPrice: true } } },
    }),
    prisma.user.count({ where: { role: "CUSTOMER", createdAt: { gte: since } } }),
  ]);

  const completedOrders = orders.filter((o) => o.status !== "CANCELLED" && o.status !== "RETURNED");
  const grossSales = completedOrders.reduce((s, o) => s + Number(o.grandTotal), 0);
  const totalGst = completedOrders.reduce((s, o) => s + Number(o.gstTotal), 0);
  const totalDiscounts = completedOrders.reduce((s, o) => s + Number(o.couponDiscount), 0);
  const costValuation = inventory.reduce((s, i) => s + i.currentStock * Number(i.product.costPrice), 0);

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Business Reports (Last {days} Days)</h1>
            <p className="text-sm text-muted-foreground">Sales, GST tax summary, inventory valuation & customer growth.</p>
          </div>
          <form className="flex gap-2">
            {[7, 30, 90, 365].map((d) => (
              <a
                key={d}
                href={`/reports?days=${d}`}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold border ${
                  days === d ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
                }`}
              >
                {d}d
              </a>
            ))}
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader><CardTitle className="text-sm text-muted-foreground">Gross Sales ({days}d)</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold text-primary">{formatINR(grossSales)}</p></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-sm text-muted-foreground">Collected GST (18%)</CardTitle></CardHeader>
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
          <CardHeader><CardTitle className="text-base">GST Tax & Order Breakdown</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2.5 px-2">Order #</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2">Taxable Value</th>
                  <th className="py-2.5 px-2">GST (18%)</th>
                  <th className="py-2.5 px-2">Grand Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {completedOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 px-2 font-mono font-semibold">{o.orderNumber}</td>
                    <td className="py-2.5 px-2">{o.status}</td>
                    <td className="py-2.5 px-2">{formatINR(Number(o.grandTotal) - Number(o.gstTotal))}</td>
                    <td className="py-2.5 px-2">{formatINR(o.gstTotal)}</td>
                    <td className="py-2.5 px-2 font-bold">{formatINR(o.grandTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}

export default function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <ReportsContent searchParams={searchParams} />
    </Suspense>
  );
}
