import { Suspense } from "react";
import Link from "next/link";
import { prisma, formatINR } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent } from "@aquacare/ui/components/ui/card";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { requireStaffOrAdmin } from "@/lib/auth";

async function OrdersContent({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  const user = await requireStaffOrAdmin();
  const sp = await searchParams;
  const q = sp.q?.trim() || "";
  const status = sp.status || "";

  const orders = await prisma.order.findMany({
    where: {
      ...(status ? { status: status as never } : {}),
      ...(q
        ? {
            OR: [
              { orderNumber: { contains: q, mode: "insensitive" } },
              { guestEmail: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { name: true, email: true } },
      _count: { select: { items: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const statuses = ["ALL", "PENDING", "CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURNED"];

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Orders & Fulfillment ({orders.length})</h1>
            <p className="text-sm text-muted-foreground">
              Manage order workflow, courier tracking, GST PDF invoices, packing slips & refunds.
            </p>
          </div>
          <form className="flex gap-2">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search order # or email..."
              className="h-10 rounded-xl border border-input bg-card px-3.5 text-sm"
            />
            <button type="submit" className="rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground">
              Search
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {statuses.map((st) => {
            const active = (st === "ALL" && !status) || status === st;
            return (
              <Link
                key={st}
                href={st === "ALL" ? "/orders" : `/orders?status=${st}`}
                className={`rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                  active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-foreground hover:bg-secondary"
                }`}
              >
                {st}
              </Link>
            );
          })}
        </div>

        <Card>
          <CardContent className="p-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-2">Order #</th>
                  <th className="py-3 px-2">Customer</th>
                  <th className="py-3 px-2">Items</th>
                  <th className="py-3 px-2">Total</th>
                  <th className="py-3 px-2">Payment</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2">Date</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-secondary/30">
                    <td className="py-3 px-2 font-mono font-bold text-primary">
                      <Link href={`/orders/${o.id}`} className="hover:underline">
                        {o.orderNumber}
                      </Link>
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-semibold">{o.user?.name || "Guest Customer"}</p>
                      <p className="text-xs text-muted-foreground">{o.user?.email || o.guestEmail}</p>
                    </td>
                    <td className="py-3 px-2">{o._count.items}</td>
                    <td className="py-3 px-2 font-bold">{formatINR(o.grandTotal)}</td>
                    <td className="py-3 px-2 text-xs">
                      <p>{o.paymentMethod}</p>
                      <Badge variant={o.paymentStatus === "PAID" ? "success" : o.paymentStatus === "FAILED" ? "destructive" : "warning"}>
                        {o.paymentStatus}
                      </Badge>
                    </td>
                    <td className="py-3 px-2">
                      <Badge variant={o.status === "DELIVERED" ? "success" : o.status === "CANCELLED" ? "destructive" : "aqua"}>
                        {o.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-2 text-xs text-muted-foreground">
                      {o.createdAt.toLocaleDateString("en-IN")}
                    </td>
                    <td className="py-3 px-2 text-right space-x-2">
                      <Link href={`/orders/${o.id}`} className="text-xs font-semibold text-primary hover:underline">
                        Manage
                      </Link>
                      <a href={`/api/orders/${o.id}/pdf?type=invoice`} className="text-xs font-semibold text-muted-foreground hover:text-foreground">
                        PDF
                      </a>
                    </td>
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

export default function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <OrdersContent searchParams={searchParams} />
    </Suspense>
  );
}
