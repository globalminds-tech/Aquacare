"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileText, Printer, RefreshCw, Truck, X } from "lucide-react";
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

  const [refundOpen, setRefundOpen] = React.useState(false);
  const [refundAmount, setRefundAmount] = React.useState(String(initial.grandTotal));
  const [refundRef, setRefundRef] = React.useState("");
  const [refundNote, setRefundNote] = React.useState("");
  const [restockQtys, setRestockQtys] = React.useState<Record<string, number>>(() =>
    Object.fromEntries(initial.items.map((it) => [it.id, it.quantity]))
  );
  const [refundError, setRefundError] = React.useState<string | null>(null);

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

  function openRefundDialog() {
    setRefundAmount(String(order.grandTotal));
    setRefundRef("");
    setRefundNote("");
    setRestockQtys(Object.fromEntries(order.items.map((it) => [it.id, it.quantity])));
    setRefundError(null);
    setRefundOpen(true);
  }

  async function submitRefund(e: React.FormEvent) {
    e.preventDefault();
    setRefundError(null);
    const parsedAmt = Number(refundAmount);
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0) {
      setRefundError("Please enter a valid refund amount greater than 0");
      return;
    }
    if (parsedAmt > order.grandTotal) {
      setRefundError(`Refund amount cannot exceed order grand total (${formatINR(order.grandTotal)})`);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "REFUNDED",
          paymentStatus: "REFUNDED",
          refundAmount: parsedAmt,
          refundReference: refundRef.trim() || null,
          note: refundNote.trim() || undefined,
          restockItems: order.items.map((it) => ({
            itemId: it.id,
            quantity: Math.max(0, Math.min(it.quantity, Number(restockQtys[it.id] ?? 0))),
          })),
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setRefundError(d.error || "Failed to process refund");
        return;
      }
      setStatus("REFUNDED");
      setPaymentStatus("REFUNDED");
      setOrder((prev) => ({
        ...prev,
        status: "REFUNDED",
        paymentStatus: "REFUNDED",
        grandTotal: Math.max(0, Number((prev.grandTotal - parsedAmt).toFixed(2))),
      }));
      setRefundOpen(false);
      router.refresh();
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
          <Button
            variant="destructive"
            onClick={openRefundDialog}
            disabled={saving || order.status === "REFUNDED"}
            className="gap-1.5"
          >
            <RefreshCw className="size-4" />
            {order.status === "REFUNDED" ? "Refunded" : "Initiate Refund"}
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

      {refundOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Proceed Refund</h2>
                <p className="text-xs text-muted-foreground">
                  Order <span className="font-mono font-semibold">{order.orderNumber}</span> · {order.paymentMethod}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setRefundOpen(false)}
                aria-label="Close refund dialog"
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Process the refund in your Razorpay Dashboard first, then enter the refunded amount and stock restock quantities below to update this order, revenue, and inventory.
            </div>

            <form onSubmit={submitRefund} className="space-y-4">
              {refundError && (
                <div className="rounded-lg bg-destructive/10 p-2.5 text-xs font-semibold text-destructive">
                  {refundError}
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-xs">Refund Amount (₹)</Label>
                <Input
                  type="number"
                  required
                  min="0.01"
                  max={order.grandTotal}
                  step="0.01"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">
                  Current Order Total: <strong>{formatINR(order.grandTotal)}</strong> · Remaining after reduction:{" "}
                  <strong>
                    {formatINR(Math.max(0, order.grandTotal - (Number(refundAmount) || 0)))}
                  </strong>
                </p>
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Inventory Stock Restock (Qty to add back)</Label>
                <div className="max-h-44 overflow-y-auto space-y-2 rounded-xl border border-border p-2.5">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{item.title}</p>
                        <p className="text-[11px] text-muted-foreground">
                          SKU {item.sku} · Ordered: {item.quantity}
                        </p>
                      </div>
                      <Input
                        type="number"
                        min={0}
                        max={item.quantity}
                        value={restockQtys[item.id] ?? item.quantity}
                        onChange={(e) =>
                          setRestockQtys((prev) => ({
                            ...prev,
                            [item.id]: Math.max(0, Math.min(item.quantity, Number(e.target.value) || 0)),
                          }))
                        }
                        className="w-20 h-8 text-center"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Razorpay Refund ID (Optional)</Label>
                  <Input
                    value={refundRef}
                    onChange={(e) => setRefundRef(e.target.value)}
                    placeholder="e.g. rfnd_..."
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Reason / Note (Optional)</Label>
                  <Input
                    value={refundNote}
                    onChange={(e) => setRefundNote(e.target.value)}
                    placeholder="Customer requested refund"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setRefundOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="destructive" disabled={saving}>
                  {saving ? "Processing..." : "Proceed Refund"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
