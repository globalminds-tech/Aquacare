"use client";

import * as React from "react";
import Link from "next/link";
import { Eye, Mail, MapPin, Phone, ShoppingBag, UserCheck, X } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Button } from "@aquacare/ui/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";

export type CustomerOrderSummary = {
  id: string;
  orderNumber: string;
  grandTotal: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
};

export type CustomerAddressSummary = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
};

export type CustomerItem = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
  orders: CustomerOrderSummary[];
  addresses: CustomerAddressSummary[];
};

export function CustomersManager({ customers }: { customers: CustomerItem[] }) {
  const [viewing, setViewing] = React.useState<CustomerItem | null>(null);

  function getSpend(c: CustomerItem): number {
    return c.orders
      .filter((o) => o.status !== "CANCELLED")
      .reduce((s, o) => s + o.grandTotal, 0);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Customers ({customers.length})</h1>
        <p className="text-sm text-muted-foreground">
          Registered shoppers, locations, order counts &amp; lifetime spend.
        </p>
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
                <th className="py-3 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {customers.map((c) => {
                const spend = getSpend(c);
                const primaryAddr = c.addresses[0];
                return (
                  <tr key={c.id}>
                    <td className="py-3 px-2">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{c.email}</p>
                    </td>
                    <td className="py-3 px-2 text-xs">{c.phone || "—"}</td>
                    <td className="py-3 px-2 text-xs">
                      {primaryAddr ? `${primaryAddr.city}, ${primaryAddr.state}` : "—"}
                    </td>
                    <td className="py-3 px-2">
                      <Badge variant="secondary">{c.orders.length}</Badge>
                    </td>
                    <td className="py-3 px-2 font-bold text-primary">{formatINR(spend)}</td>
                    <td className="py-3 px-2 text-xs text-muted-foreground">
                      {new Date(c.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="py-3 px-2 text-right">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        title="View customer details"
                        aria-label="View customer"
                        onClick={() => setViewing(c)}
                      >
                        <Eye className="size-3.5 text-primary" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {viewing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setViewing(null)}
        >
          <Card
            className="w-full max-w-2xl max-h-[85vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3 border-b border-border">
              <div className="min-w-0">
                <CardTitle className="text-base truncate">{viewing.name}</CardTitle>
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5">
                  <Mail className="size-3" />
                  {viewing.email}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label="Close"
                onClick={() => setViewing(null)}
              >
                <X className="size-4" />
              </Button>
            </CardHeader>

            <CardContent className="space-y-5 pt-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={viewing.isActive ? "success" : "outline"}>
                  {viewing.isActive ? "Active" : "Inactive"}
                </Badge>
                <Badge variant={viewing.emailVerifiedAt ? "secondary" : "outline"} className="gap-1">
                  <UserCheck className="size-3" />
                  {viewing.emailVerifiedAt ? "Email Verified" : "Email Unverified"}
                </Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-border bg-secondary/20 p-3.5">
                <div>
                  <p className="text-[11px] font-medium uppercase text-muted-foreground">Phone</p>
                  <p className="font-medium mt-0.5 flex items-center gap-1 text-xs">
                    <Phone className="size-3 text-muted-foreground shrink-0" />
                    {viewing.phone || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase text-muted-foreground">Joined</p>
                  <p className="font-medium mt-0.5 text-xs">
                    {new Date(viewing.createdAt).toLocaleDateString("en-IN")}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase text-muted-foreground">Orders</p>
                  <p className="font-semibold mt-0.5">{viewing.orders.length}</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium uppercase text-muted-foreground">Lifetime Value</p>
                  <p className="font-bold mt-0.5 text-primary">{formatINR(getSpend(viewing))}</p>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                  <MapPin className="size-3.5" />
                  Saved Addresses ({viewing.addresses.length})
                </p>
                {viewing.addresses.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No saved addresses on file.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {viewing.addresses.map((addr) => (
                      <div key={addr.id} className="rounded-xl border border-border p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{addr.label}</span>
                          {addr.isDefault && <Badge variant="secondary">Default</Badge>}
                        </div>
                        <p className="font-medium">{addr.fullName}</p>
                        <p className="text-muted-foreground">
                          {addr.line1}
                          {addr.line2 ? `, ${addr.line2}` : ""}
                        </p>
                        <p className="text-muted-foreground">
                          {addr.city}, {addr.state} - {addr.pincode}
                        </p>
                        <p className="text-muted-foreground">Phone: {addr.phone}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-1.5">
                  <ShoppingBag className="size-3.5" />
                  Order History ({viewing.orders.length})
                </p>
                {viewing.orders.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-3 text-xs text-muted-foreground">
                    No orders placed yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {viewing.orders.map((o) => (
                      <div
                        key={o.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-xs"
                      >
                        <div>
                          <Link
                            href={`/admin-portal/orders/${o.id}`}
                            className="font-mono font-semibold text-primary hover:underline"
                          >
                            {o.orderNumber}
                          </Link>
                          <p className="text-muted-foreground mt-0.5">
                            {new Date(o.createdAt).toLocaleDateString("en-IN")} · {o.paymentMethod} ({o.paymentStatus})
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{o.status}</Badge>
                          <span className="font-bold text-sm">{formatINR(o.grandTotal)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <Button type="button" variant="outline" size="sm" onClick={() => setViewing(null)}>
                  Close
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
