import { StorefrontShell } from "@/components/storefront-shell";
import { CartClient } from "@/components/cart-client";

export default function CartPage() {
  return (
    <StorefrontShell>
      <CartClient />
    </StorefrontShell>
  );
}
