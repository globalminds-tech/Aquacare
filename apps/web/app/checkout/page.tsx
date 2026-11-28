import { Suspense } from "react";
import { StorefrontShell } from "@/components/storefront-shell";
import { CheckoutClient } from "@/components/checkout-client";

export default function CheckoutPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="max-w-7xl mx-auto p-8">Loading checkout...</div>}>
        <CheckoutClient />
      </Suspense>
    </StorefrontShell>
  );
}
