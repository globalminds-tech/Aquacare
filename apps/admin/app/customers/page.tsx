import { Suspense } from "react";
import { prisma, formatINR } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent } from "@aquacare/ui/components/ui/card";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { requireStaffOrAdmin } from "@/lib/auth";

async function CustomersContent() {
  const user = await requireStaffOrAdmin();
  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    include: {
      orders: { select: { grandTotal: true, status: true } },
      addresses: { select: { city: true, state: true }, take: 1 },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Customers ({customers.length})</h1>
          <p className="text-sm text-muted-foreground">Registered shoppers, locations, order counts & lifetime spend.</p>
        </div>

        <Card>
          <CardContent className="p-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-2">Customer</th>
                  <th className="py-3 px-2">Phone</th>
                  <th className="py-3 px-2">Location</th>
                  <th className="py-3 px-2">Orders</th>
                  <th className="py-3 px-2">Lifetime Value</th>
                  <th className="py-3 px-2">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {customers.map((c) => {
                  const spend = c.orders
                    .filter((o) => o.status !== "CANCELLED")
                    .reduce((s, o) => s + Number(o.grandTotal), 0);
                  return (
                    <tr key={c.id}>
                      <td className="py-3 px-2">
                        <p className="font-semibold">{c.name}</p>
                        <p className="text-xs text-muted-foreground">{c.email}</p>
                      </td>
                      <td className="py-3 px-2 text-xs">{c.phone || "—"}</td>
                      <td className="py-3 px-2 text-xs">
                        {c.addresses[0] ? `${c.addresses[0].city}, ${c.addresses[0].state}` : "—"}
                      </td>
                      <td className="py-3 px-2">
                        <Badge variant="secondary">{c.orders.length}</Badge>
                      </td>
                      <td className="py-3 px-2 font-bold text-primary">{formatINR(spend)}</td>
                      <td className="py-3 px-2 text-xs text-muted-foreground">
                        {c.createdAt.toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <CustomersContent />
    </Suspense>
  );
}
