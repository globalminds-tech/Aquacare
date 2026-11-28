"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileText, Printer, RefreshCw, Truck } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { Select } from "@aquacare/ui/components/ui/select";
import { Textarea } from "@aquacare/ui/components/ui/textarea";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";

type OrderDetailData = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number;
  discountTotal: number;
  couponCode: string | null;
  couponDiscount: number;
  gstTotal: number;
  shippingFee: number;
  grandTotal: number;
  trackingNumber: string | null;
  courierName: string | null;
  notes: string | null;
  shippingAddress: Record<string, string>;
  createdAt: string;
  user: { name: string; email: string; phone: string | null } | null;
  guestEmail: string | null;
  guestPhone: string | null;
  items: Array<{
    id: string;
    sku: string;
    title: string;
    imageUrl: string | null;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
  }>;
  history: Array<{
    id: string;
    status: string;
    note: string | null;
    createdAt: string;
  }>;
};

export function OrderDetailClient({ order: initial }: { order: OrderDetailData }) {
  const router = useRouter();
  const [order, setOrder] = React.useState(initial);
  const [status, setStatus] = React.useState(initial.status);
  const [paymentStatus, setPaymentStatus] = React.useState(initial.paymentStatus);
  const [courierName, setCourierName] = React.useState(initial.courierName || "BlueDart Express");
  const [trackingNumber, setTrackingNumber] = React.useState(initial.trackingNumber || "");
  const [notes, setNotes] = React.useState(initial.notes || "");
  const [saving, setSaving] = React.useState(false);

  async function saveUpdate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          paymentStatus,
          courierName,
          trackingNumber: trackingNumber || null,
          notes: notes || null,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        setOrder((prev) => ({ ...prev, ...d.order }));
        router.refresh();
        alert("Order updated (stock & timeline synced)");
      }
    } finally {
      setSaving(false);
    }
  }

  async function initiateRefund() {
    if (!confirm("Mark order REFUNDED and auto-restock inventory?")) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "REFUNDED",
          paymentStatus: "REFUNDED",
          note: "Refund initiated by admin",
        }),
      });
      if (res.ok) {
        setStatus("REFUNDED");
        setPaymentStatus("REFUNDED");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-mono">{order.orderNumber}</h1>
          <p className="text-sm text-muted-foreground">
            Placed on {new Date(order.createdAt).toLocaleString("en-IN")} · {order.paymentMethod}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/orders/${order.id}/pdf?type=invoice`}>
            <Button variant="outline" className="gap-1.5">
              <FileText className="size-4" />
              GST Invoice PDF
            </Button>
          </a>
          <a href={`/api/orders/${order.id}/pdf?type=slip`}>
            <Button variant="outline" className="gap-1.5">
              <Printer className="size-4" />
              Packing Slip PDF
            </Button>
          </a>
          <Button variant="destructive" onClick={initiateRefund} disabled={saving} className="gap-1.5">
            <RefreshCw className="size-4" />
            Initiate Refund
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ordered Items</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={item.imageUrl || "/demo/products/ro-royal.svg"}
                      alt={item.title}
                      className="size-12 rounded-lg border border-border bg-white object-contain p-1"
                    />
                    <div>
                      <p className="font-semibold text-sm">{item.title}</p>
                      <p className="text-xs font-mono text-muted-foreground">
                        SKU {item.sku} · Qty {item.quantity} × {formatINR(item.unitPrice)}
                      </p>
                    </div>
                  </div>
                  <p className="font-bold">{formatINR(item.lineTotal)}</p>
                </div>
              ))}
              <div className="border-t border-border pt-3 text-sm space-y-1 text-right">
                <p>Subtotal: <span className="font-semibold">{formatINR(order.subtotal)}</span></p>
                <p className="text-xs text-muted-foreground">Included GST (18%): {formatINR(order.gstTotal)}</p>
                {order.couponDiscount > 0 && (
                  <p className="text-success">Coupon ({order.couponCode}): -{formatINR(order.couponDiscount)}</p>
                )}
                <p className="text-lg font-bold text-primary">Grand Total: {formatINR(order.grandTotal)}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Order Timeline</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {order.history.map((h) => (
                <div key={h.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-xs">
                  <div>
                    <Badge variant="aqua">{h.status}</Badge>
                    <span className="ml-2 text-foreground">{h.note}</span>
                  </div>
                  <span className="text-muted-foreground">
                    {new Date(h.createdAt).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="size-4 text-primary" />
                Update Status & Tracking
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveUpdate} className="space-y-3">
                <div className="space-y-1">
                  <Label>Order Status</Label>
                  <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                    {["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURNED", "REFUNDED"].map(
                      (st) => <option key={st} value={st}>{st}</option>
                    )}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Payment Status</Label>
                  <Select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                    {["PENDING", "PAID", "FAILED", "REFUNDED"].map((ps) => (
                      <option key={ps} value={ps}>{ps}</option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Courier Name</Label>
                  <Input value={courierName} onChange={(e) => setCourierName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Tracking Number</Label>
                  <Input value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="AWB / Tracking ID" />
                </div>
                <div className="space-y-1">
                  <Label>Internal Notes</Label>
                  <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <Button type="submit" disabled={saving} className="w-full">
                  {saving ? "Saving..." : "Save Order Update"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Customer & Shipping Address</CardTitle>
            </CardHeader>
            <CardContent className="text-sm space-y-1">
              <p className="font-semibold">{order.shippingAddress.fullName || order.user?.name}</p>
              <p className="text-muted-foreground">{order.user?.email || order.guestEmail}</p>
              <p className="text-muted-foreground">{order.shippingAddress.phone || order.guestPhone}</p>
              <p className="pt-2 text-xs">
                {order.shippingAddress.line1}, {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
