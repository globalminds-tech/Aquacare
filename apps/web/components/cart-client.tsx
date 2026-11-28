"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingCart, Tag, Trash2 } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { useStorefront } from "@/components/storefront-context";

export function CartClient() {
  const { cartItems, cartSubtotal, cartSavings, updateCartQty, removeCartItem, showToast } =
    useStorefront();

  const [couponInput, setCouponInput] = React.useState("");
  const [appliedCoupon, setAppliedCoupon] = React.useState<{
    code: string;
    discount: number;
  } | null>(null);

  async function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponInput, subtotal: cartSubtotal }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(d.error || "Invalid coupon", "error");
      return;
    }
    setAppliedCoupon({ code: d.code, discount: d.discount });
    showToast(`Coupon ${d.code} applied! Saved ${formatINR(d.discount)}`);
  }

  const shippingFee = cartSubtotal >= 999 || cartSubtotal === 0 ? 0 : 99;
  const finalTotal = Math.max(0, cartSubtotal - (appliedCoupon?.discount || 0) + shippingFee);
  const includedGst = Math.round((finalTotal * 18) / 118);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Your Shopping Cart</h1>

      {cartItems.length === 0 ? (
        <div className="aqua-card p-12 text-center space-y-4">
          <ShoppingCart className="size-12 text-primary/40 mx-auto" />
          <h2 className="text-xl font-bold">Your AquaCare cart is empty</h2>
          <p className="text-sm text-muted-foreground">
            Explore RO, UV, Alkaline purifiers or genuine filter replacement kits.
          </p>
          <Link href="/shop">
            <Button className="rounded-full px-6">Browse Water Purifiers</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            {cartItems.map((item) => (
              <div
                key={item.id}
                className="aqua-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="size-20 rounded-xl border border-border bg-white p-1.5 object-contain shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-bold uppercase text-primary">{item.brandName}</p>
                    <Link
                      href={`/products/${item.slug}`}
                      className="font-bold text-sm text-foreground hover:text-primary line-clamp-2"
                    >
                      {item.name}
                    </Link>
                    <div className="flex items-baseline gap-2">
                      <span className="font-extrabold text-sm">{formatINR(item.unitPrice)}</span>
                      {item.mrp > item.unitPrice && (
                        <span className="text-xs line-through text-muted-foreground">
                          {formatINR(item.mrp)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                  <div className="flex items-center rounded-full border border-border bg-muted/50 px-1.5 h-9">
                    <button
                      type="button"
                      onClick={() =>
                        item.quantity > 1
                          ? updateCartQty(item.productId, item.quantity - 1, item.variantId)
                          : removeCartItem(item.id)
                      }
                      className="p-1.5"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="px-3 text-xs font-bold">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateCartQty(item.productId, item.quantity + 1, item.variantId)
                      }
                      disabled={item.quantity >= item.availableStock}
                      className="p-1.5 disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>

                  <p className="font-extrabold text-base w-24 text-right">
                    {formatINR(item.lineTotal)}
                  </p>

                  <button
                    type="button"
                    onClick={() => removeCartItem(item.id)}
                    aria-label="Remove item"
                    className="p-1.5 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 aqua-card p-6 space-y-5 sticky top-24">
            <h2 className="text-lg font-extrabold">Order Summary</h2>

            <form onSubmit={applyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="Promo code (e.g. PUREWATER10)"
                  className="pl-8 font-mono text-xs uppercase"
                />
              </div>
              <Button type="submit" variant="outline" size="sm">
                Apply
              </Button>
            </form>

            <div className="space-y-2 text-sm border-t border-border pt-4">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="font-semibold">{formatINR(cartSubtotal)}</span>
              </div>
              {cartSavings > 0 && (
                <div className="flex justify-between text-success">
                  <span>Product Savings</span>
                  <span>-{formatINR(cartSavings)}</span>
                </div>
              )}
              {appliedCoupon && (
                <div className="flex justify-between text-success font-semibold">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-{formatINR(appliedCoupon.discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span className="font-semibold text-success">
                  {shippingFee === 0 ? "FREE" : formatINR(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Included GST (18%)</span>
                <span>{formatINR(includedGst)}</span>
              </div>
              <div className="flex justify-between text-lg font-extrabold border-t border-border pt-3 text-primary">
                <span>Total Payable</span>
                <span>{formatINR(finalTotal)}</span>
              </div>
            </div>

            <Link
              href={
                appliedCoupon
                  ? `/checkout?coupon=${encodeURIComponent(appliedCoupon.code)}`
                  : "/checkout"
              }
              className="block"
            >
              <Button className="w-full h-11 rounded-full font-bold gap-2 bg-success hover:bg-[#258220]">
                Proceed to Checkout <ArrowRight className="size-4" />
              </Button>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
