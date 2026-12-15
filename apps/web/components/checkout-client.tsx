"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CreditCard, Lock, ShieldCheck, Truck } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import {
  EMAIL_HTML_PATTERN,
  EMAIL_VALIDATION_MESSAGE,
  PHONE_HTML_PATTERN,
  PHONE_VALIDATION_MESSAGE,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
} from "@aquacare/ui/lib/validation";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import { useStorefront } from "@/components/storefront-context";

type RazorpaySuccessResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayInstance = {
  open: () => void;
  on: (event: string, handler: (res: { error?: { description?: string } }) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  const src = "https://checkout.razorpay.com/v1/checkout.js";
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
  if (existing) {
    return new Promise((resolve) => {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener("error", () => resolve(false), { once: true });
    });
  }

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

type SavedAddress = {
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

export function CheckoutClient({
  customer,
  savedAddresses = [],
}: {
  customer?: { name: string; email: string; phone?: string | null } | null;
  savedAddresses?: SavedAddress[];
}) {
  const router = useRouter();
  const sp = useSearchParams();
  const { cartItems, cartSubtotal, refreshCart, showToast } = useStorefront();

  const defaultAddr = savedAddresses[0] || null;
  const [selectedAddressId, setSelectedAddressId] = React.useState<string>(
    defaultAddr?.id || "new"
  );
  const [fullName, setFullName] = React.useState(customer?.name || defaultAddr?.fullName || "");
  const [email, setEmail] = React.useState(customer?.email || "");
  const [phone, setPhone] = React.useState(defaultAddr?.phone || customer?.phone || "");
  const [line1, setLine1] = React.useState(defaultAddr?.line1 || "");
  const [line2, setLine2] = React.useState(defaultAddr?.line2 || "");
  const [city, setCity] = React.useState(defaultAddr?.city || "");
  const [state, setState] = React.useState(defaultAddr?.state || "");
  const [pincode, setPincode] = React.useState(defaultAddr?.pincode || "");

  function applySavedAddress(addr: SavedAddress | null) {
    if (!addr) {
      setSelectedAddressId("new");
      setPhone(customer?.phone || "");
      setLine1("");
      setLine2("");
      setCity("");
      setState("");
      setPincode("");
      return;
    }
    setSelectedAddressId(addr.id);
    if (!customer) setFullName(addr.fullName);
    setPhone(addr.phone);
    setLine1(addr.line1);
    setLine2(addr.line2 || "");
    setCity(addr.city);
    setState(addr.state);
    setPincode(addr.pincode);
  }
  const [shippingMethod, setShippingMethod] = React.useState<"standard" | "express">("standard");
  const [paymentMethod, setPaymentMethod] = React.useState<"RAZORPAY" | "COD">("RAZORPAY");
  const [couponCode, setCouponCode] = React.useState(sp.get("coupon") || "");
  const [couponDiscount, setCouponDiscount] = React.useState(0);
  const [submitting, setSubmitting] = React.useState(false);

  const [testModal, setTestModal] = React.useState<{
    orderId: string;
    orderNumber: string;
    razorpayOrderId: string;
    amount: number;
  } | null>(null);
  const [activeRzpOrderId, setActiveRzpOrderId] = React.useState<string | null>(null);
  const completedRef = React.useRef(false);

  React.useEffect(() => {
    if (couponCode && cartSubtotal > 0) {
      fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode, subtotal: cartSubtotal }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.valid) setCouponDiscount(d.discount);
        })
        .catch(() => {});
    }
  }, [couponCode, cartSubtotal]);

  const shippingFee = shippingMethod === "express" ? 249 : cartSubtotal >= 999 ? 0 : 99;
  const grandTotal = Math.max(0, cartSubtotal - couponDiscount + shippingFee);
  const includedGst = Math.round((grandTotal * 18) / 118);

  const tryReconcile = React.useCallback(async (orderId: string): Promise<string | null> => {
    try {
      const recRes = await fetch("/api/payments/razorpay/reconcile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const recData = (await recRes.json().catch(() => null)) as {
        reconciled?: boolean;
        orderNumber?: string;
      } | null;
      if (recRes.ok && recData?.reconciled && recData.orderNumber) {
        return recData.orderNumber;
      }
    } catch {}
    return null;
  }, []);

  const finishRazorpaySuccess = React.useCallback(
    async (orderNumber: string) => {
      if (completedRef.current) return;
      completedRef.current = true;
      setActiveRzpOrderId(null);
      document.querySelectorAll(".razorpay-container").forEach((el) => el.remove());
      document.body.style.overflow = "";
      showToast(`Payment successful! Order ${orderNumber} confirmed.`);
      await refreshCart();
      router.replace(`/orders/${orderNumber}`);
      router.refresh();
    },
    [refreshCart, router, showToast]
  );

  React.useEffect(() => {
    if (!activeRzpOrderId) return;
    let cancelled = false;

    const check = async () => {
      if (cancelled || completedRef.current) return;
      const orderNumber = await tryReconcile(activeRzpOrderId);
      if (!cancelled && orderNumber) {
        await finishRazorpaySuccess(orderNumber);
      }
    };

    const interval = setInterval(check, 2500);
    const onFocus = () => {
      void check();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") void check();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [activeRzpOrderId, tryReconcile, finishRazorpaySuccess]);

  const releasePendingOrder = React.useCallback(
    async (orderId: string, razorpayOrderId: string, reason: string) => {
      try {
        await fetch("/api/payments/razorpay/cancel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId, razorpayOrderId, reason }),
        });
      } catch {}
    },
    []
  );

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || activeRzpOrderId) return;
    if (cartItems.length === 0) {
      showToast("Your cart is empty", "error");
      return;
    }

    const normalizedEmail = normalizeEmail(email);
    const trimmedPhone = phone.trim();

    if (!customer && !isValidEmail(normalizedEmail)) {
      showToast(EMAIL_VALIDATION_MESSAGE, "error");
      return;
    }
    if (!isValidPhone(trimmedPhone)) {
      showToast(PHONE_VALIDATION_MESSAGE, "error");
      return;
    }

    setSubmitting(true);
    let keepLockedForPopup = false;
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email: normalizedEmail,
          phone: trimmedPhone,
          line1,
          line2,
          city,
          state,
          pincode,
          shippingMethod,
          paymentMethod,
          couponCode: couponCode || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Checkout failed", "error");
        return;
      }

      if (paymentMethod === "COD") {
        await refreshCart();
        router.push(`/orders/${data.orderNumber}`);
        return;
      }

      if (data.simulatedTestMode || !data.razorpayKeyId) {
        setTestModal({
          orderId: data.orderId,
          orderNumber: data.orderNumber,
          razorpayOrderId: data.razorpayOrderId,
          amount: data.grandTotal,
        });
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        await releasePendingOrder(
          data.orderId,
          data.razorpayOrderId,
          "Failed to load Razorpay checkout script"
        );
        showToast("Failed to load Razorpay checkout. Please try again.", "error");
        return;
      }

      const rzp = new window.Razorpay({
        key: data.razorpayKeyId,
        amount: Math.round(data.grandTotal * 100),
        currency: "INR",
        name: "AquaCareShop.com",
        description: `Order ${data.orderNumber}`,
        order_id: data.razorpayOrderId,
        prefill: {
          name: fullName,
          email,
          contact: phone,
        },
        theme: { color: "#0B3B8C" },
        handler: async (response: RazorpaySuccessResponse) => {
          try {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: data.orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json().catch(() => null)) as {
              orderNumber?: string;
              paymentStatus?: string;
              awaitingWebhook?: boolean;
              error?: string;
            } | null;
            if (verifyRes.ok && verifyData?.orderNumber) {
              if (verifyData.paymentStatus === "PAID" || !verifyData.awaitingWebhook) {
                await finishRazorpaySuccess(verifyData.orderNumber);
                return;
              }
              // Wait briefly for the webhook to update the order status in DB
              for (let attempt = 0; attempt < 7; attempt++) {
                await new Promise((r) => setTimeout(r, 1500));
                const reconciledOrder = await tryReconcile(data.orderId);
                if (reconciledOrder) {
                  await finishRazorpaySuccess(reconciledOrder);
                  return;
                }
              }
              setActiveRzpOrderId(null);
              document.querySelectorAll(".razorpay-container").forEach((el) => el.remove());
              document.body.style.overflow = "";
              showToast("Payment received! Order will confirm once webhook arrives.");
              await refreshCart();
              router.replace(`/orders/${verifyData.orderNumber}`);
              router.refresh();
              return;
            }
            const reconciledOrder = await tryReconcile(data.orderId);
            if (reconciledOrder) {
              await finishRazorpaySuccess(reconciledOrder);
              return;
            }
            setSubmitting(false);
            showToast(verifyData?.error || "Payment verification failed", "error");
          } catch {
            const reconciledOrder = await tryReconcile(data.orderId);
            if (reconciledOrder) {
              await finishRazorpaySuccess(reconciledOrder);
              return;
            }
            setSubmitting(false);
            showToast("Network error verifying payment. Please check My Account.", "error");
          }
        },
        modal: {
          ondismiss: async () => {
            const reconciledOrder = await tryReconcile(data.orderId);
            if (reconciledOrder) {
              await finishRazorpaySuccess(reconciledOrder);
              return;
            }
            await releasePendingOrder(
              data.orderId,
              data.razorpayOrderId,
              "Payment window dismissed before completion"
            );
            setActiveRzpOrderId(null);
            setSubmitting(false);
            showToast("Payment cancelled and reserved stock released", "error");
          },
        },
      });

      rzp.on("payment.failed", (resp) => {
        showToast(resp?.error?.description || "Razorpay payment failed", "error");
      });
      completedRef.current = false;
      setActiveRzpOrderId(data.orderId);
      keepLockedForPopup = true;
      try {
        rzp.open();
      } catch {
        keepLockedForPopup = false;
        setActiveRzpOrderId(null);
        await releasePendingOrder(
          data.orderId,
          data.razorpayOrderId,
          "Razorpay checkout failed to open"
        );
        showToast("Unable to open Razorpay checkout", "error");
        return;
      }

      // If Razorpay aborted immediately (e.g. "This browser is not supported" alert)
      // without mounting .razorpay-container, release the reserved stock once dismissed.
      window.setTimeout(async () => {
        if (completedRef.current) return;
        const containerOpen = Boolean(document.querySelector(".razorpay-container"));
        if (!containerOpen) {
          const reconciledOrder = await tryReconcile(data.orderId);
          if (reconciledOrder) {
            await finishRazorpaySuccess(reconciledOrder);
            return;
          }
          await releasePendingOrder(
            data.orderId,
            data.razorpayOrderId,
            "Razorpay checkout blocked or unsupported in browser"
          );
          setActiveRzpOrderId(null);
          setSubmitting(false);
        }
      }, 600);
    } finally {
      if (!keepLockedForPopup) {
        setSubmitting(false);
      }
    }
  }

  async function completeSimulatedRazorpay() {
    if (!testModal) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/payments/razorpay/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: testModal.orderId,
          razorpay_order_id: testModal.razorpayOrderId,
          razorpay_payment_id: `pay_test_${Date.now()}`,
          simulated: true,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        await finishRazorpaySuccess(d.orderNumber);
      } else {
        showToast(d.error || "Payment verification failed", "error");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Secure Checkout</h1>

      <form onSubmit={placeOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="aqua-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Truck className="size-5 text-primary" />
              Delivery &amp; Installation Address
            </h2>
            {savedAddresses.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-muted-foreground">Saved Addresses</p>
                <div className="flex flex-wrap gap-2">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => applySavedAddress(addr)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                        selectedAddressId === addr.id
                          ? "border-primary bg-secondary/70 font-semibold text-primary"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      <span className="font-bold">{addr.label}</span>
                      {addr.isDefault ? " (Default)" : ""} · {addr.city} - {addr.pincode}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => applySavedAddress(null)}
                    className={`rounded-xl border px-3 py-2 text-xs transition-colors ${
                      selectedAddressId === "new"
                        ? "border-primary bg-secondary/70 font-semibold text-primary"
                        : "border-border hover:border-primary/40"
                    }`}
                  >
                    + Use Another Address
                  </button>
                </div>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label>Full Name</Label>
                <Input
                  required
                  value={fullName}
                  readOnly={Boolean(customer)}
                  onChange={(e) => {
                    if (!customer) setFullName(e.target.value);
                  }}
                  className={customer ? "bg-muted/60 cursor-not-allowed text-foreground/80" : undefined}
                  placeholder="Priya Sharma"
                />
              </div>
              <div className="space-y-1">
                <Label>Email (for GST Invoice)</Label>
                <Input
                  required
                  type="email"
                  pattern={!customer ? EMAIL_HTML_PATTERN : undefined}
                  title={!customer ? EMAIL_VALIDATION_MESSAGE : undefined}
                  value={email}
                  readOnly={Boolean(customer)}
                  onChange={(e) => {
                    if (!customer) setEmail(e.target.value);
                  }}
                  className={customer ? "bg-muted/60 cursor-not-allowed text-foreground/80" : undefined}
                  placeholder="name@example.com"
                />
              </div>
              <div className="space-y-1">
                <Label>Mobile Number</Label>
                <Input
                  required
                  type="tel"
                  inputMode="tel"
                  pattern={PHONE_HTML_PATTERN}
                  title={PHONE_VALIDATION_MESSAGE}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98401 12233"
                />
              </div>
              <div className="space-y-1">
                <Label>PIN Code</Label>
                <Input required value={pincode} onChange={(e) => setPincode(e.target.value)} placeholder="600088" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Address Line 1</Label>
                <Input required value={line1} onChange={(e) => setLine1(e.target.value)} placeholder="House / Flat No, Street" />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label>Landmark / Line 2 (Optional)</Label>
                <Input value={line2} onChange={(e) => setLine2(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>City</Label>
                <Input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Chennai" />
              </div>
              <div className="space-y-1">
                <Label>State</Label>
                <Input required value={state} onChange={(e) => setState(e.target.value)} placeholder="Tamil Nadu" />
              </div>
            </div>
          </div>

          <div className="aqua-card p-6 space-y-4">
            <h2 className="text-lg font-extrabold">Shipping &amp; Payment Method</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <label className={`rounded-xl border p-3.5 cursor-pointer ${shippingMethod === "standard" ? "border-primary bg-secondary/60" : "border-border"}`}>
                <input type="radio" name="ship" checked={shippingMethod === "standard"} onChange={() => setShippingMethod("standard")} className="mr-2" />
                <span className="font-bold">Standard Delivery</span>
                <p className="text-xs text-muted-foreground mt-1">2–5 days · {cartSubtotal >= 999 ? "FREE" : "₹99"}</p>
              </label>
              <label className={`rounded-xl border p-3.5 cursor-pointer ${shippingMethod === "express" ? "border-primary bg-secondary/60" : "border-border"}`}>
                <input type="radio" name="ship" checked={shippingMethod === "express"} onChange={() => setShippingMethod("express")} className="mr-2" />
                <span className="font-bold">Express Priority</span>
                <p className="text-xs text-muted-foreground mt-1">1–2 days · ₹249</p>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2">
              <label className={`rounded-xl border p-3.5 cursor-pointer ${paymentMethod === "RAZORPAY" ? "border-primary bg-secondary/60" : "border-border"}`}>
                <input type="radio" name="pay" checked={paymentMethod === "RAZORPAY"} onChange={() => setPaymentMethod("RAZORPAY")} className="mr-2" />
                <span className="font-bold inline-flex items-center gap-1.5"><CreditCard className="size-4 text-primary" /> Razorpay (UPI / Card)</span>
                <p className="text-xs text-muted-foreground mt-1">UPI, Cards, NetBanking &amp; Wallets</p>
              </label>
              <label className={`rounded-xl border p-3.5 cursor-pointer ${paymentMethod === "COD" ? "border-primary bg-secondary/60" : "border-border"}`}>
                <input type="radio" name="pay" checked={paymentMethod === "COD"} onChange={() => setPaymentMethod("COD")} className="mr-2" />
                <span className="font-bold">Cash on Delivery (COD)</span>
                <p className="text-xs text-muted-foreground mt-1">Pay at doorstep delivery</p>
              </label>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 aqua-card p-6 space-y-4 sticky top-24">
          <h2 className="text-lg font-extrabold">Order Summary ({cartItems.length} items)</h2>
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {cartItems.map((i) => (
              <div key={i.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-medium">
                  {i.quantity}× {i.name}
                </span>
                <span className="font-bold shrink-0">{formatINR(i.lineTotal)}</span>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-2 border-t border-border">
            <Input
              placeholder="Coupon code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              className="font-mono text-xs uppercase"
            />
          </div>

          <div className="space-y-1.5 text-sm border-t border-border pt-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>{formatINR(cartSubtotal)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-success">
                <span>Coupon Discount</span>
                <span>-{formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span>{shippingFee === 0 ? "FREE" : formatINR(shippingFee)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Included GST (18%)</span>
              <span>{formatINR(includedGst)}</span>
            </div>
            <div className="flex justify-between text-xl font-extrabold text-primary pt-2 border-t border-border">
              <span>Total</span>
              <span>{formatINR(grandTotal)}</span>
            </div>
          </div>

          <Button
            type="submit"
            disabled={submitting || cartItems.length === 0}
            className="w-full h-12 rounded-full font-bold bg-success hover:bg-[#258220] gap-2"
          >
            <Lock className="size-4" />
            {submitting ? "Placing Order..." : paymentMethod === "COD" ? "Place COD Order" : "Pay & Confirm Order"}
          </Button>
          <p className="text-[11px] text-center text-muted-foreground flex items-center justify-center gap-1">
            <ShieldCheck className="size-3.5 text-success" />
            Stock is reserved &amp; validated transactionally
          </p>
        </div>
      </form>

      {testModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl space-y-4 border border-border">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <p className="text-xs font-bold uppercase text-primary">Razorpay Test Checkout</p>
                <p className="font-mono text-sm font-bold">{testModal.orderNumber}</p>
              </div>
              <span className="text-xl font-extrabold text-primary">{formatINR(testModal.amount)}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Razorpay Test Mode Gateway: Click below to authorize test payment and confirm stock deduction.
            </p>
            <Button onClick={completeSimulatedRazorpay} disabled={submitting} className="w-full h-11 rounded-full bg-success hover:bg-[#258220]">
              {submitting ? "Verifying..." : "Simulate Successful Razorpay Payment"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
