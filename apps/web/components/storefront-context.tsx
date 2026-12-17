"use client";

import * as React from "react";

export type CartItemDto = {
  id: string;
  productId: string;
  variantId: string | null;
  slug: string;
  sku: string;
  name: string;
  variantName: string | null;
  brandName: string;
  imageUrl: string;
  mrp: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  availableStock: number;
};

type ToastItem = { id: number; message: string; type: "success" | "error" };

type StorefrontCtx = {
  cartItems: CartItemDto[];
  cartCount: number;
  cartSubtotal: number;
  cartSavings: number;
  wishlistIds: string[];
  wishlistLoaded: boolean;
  addToCart: (
    productId: string,
    opts?: {
      quantity?: number;
      variantId?: string | null;
      itemMeta?: { name: string; brand: string; category: string; price: number };
    }
  ) => Promise<void>;
  updateCartQty: (productId: string, quantity: number, variantId?: string | null) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  showToast: (message: string, type?: "success" | "error") => void;
};

const Ctx = React.createContext<StorefrontCtx | null>(null);

export function StorefrontProvider({ children }: { children: React.ReactNode }) {
  const [cartItems, setCartItems] = React.useState<CartItemDto[]>([]);
  const [cartCount, setCartCount] = React.useState(0);
  const [cartSubtotal, setCartSubtotal] = React.useState(0);
  const [cartSavings, setCartSavings] = React.useState(0);
  const [wishlistIds, setWishlistIds] = React.useState<string[]>([]);
  const [wishlistLoaded, setWishlistLoaded] = React.useState(false);
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const showToast = React.useCallback((message: string, type: "success" | "error" = "success") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const applyCartData = React.useCallback((data: Record<string, unknown>) => {
    setCartItems((data.items as CartItemDto[]) || []);
    setCartCount(Number(data.count || 0));
    setCartSubtotal(Number(data.subtotal || 0));
    setCartSavings(Number(data.savings || 0));
  }, []);

  const refreshCart = React.useCallback(async () => {
    const res = await fetch("/api/cart", { cache: "no-store" });
    if (res.ok) applyCartData(await res.json());
  }, [applyCartData]);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("gclid")) {
      sessionStorage.setItem("fromGoogleAds", "1");
    }
    fetch("/api/cart", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) applyCartData(d);
      })
      .catch(() => {});
    fetch("/api/wishlist", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.productIds) setWishlistIds(d.productIds);
      })
      .catch(() => {})
      .finally(() => setWishlistLoaded(true));
  }, [applyCartData]);

  const addToCart = React.useCallback(
    async (
      productId: string,
      opts?: {
        quantity?: number;
        variantId?: string | null;
        itemMeta?: { name: string; brand: string; category: string; price: number };
      }
    ) => {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          variantId: opts?.variantId ?? null,
          quantity: opts?.quantity ?? 1,
          mode: "add",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not add to cart", "error");
        return;
      }
      applyCartData(data);
      showToast("Added to your cart!");
    },
    [applyCartData, showToast]
  );

  const updateCartQty = React.useCallback(
    async (productId: string, quantity: number, variantId?: string | null) => {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, variantId: variantId ?? null, quantity, mode: "set" }),
      });
      if (res.ok) applyCartData(await res.json());
    },
    [applyCartData]
  );

  const removeCartItem = React.useCallback(
    async (itemId: string) => {
      const res = await fetch(`/api/cart?itemId=${encodeURIComponent(itemId)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        applyCartData(await res.json());
        showToast("Removed from cart");
      }
    },
    [applyCartData, showToast]
  );

  const toggleWishlist = React.useCallback(
    async (productId: string) => {
      const res = await fetch("/api/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (res.status === 401) {
        showToast("Sign in to save items to your wishlist", "error");
        return;
      }
      if (res.ok) {
        setWishlistIds((prev) =>
          data.wishlisted ? [...prev, productId] : prev.filter((id) => id !== productId)
        );
        showToast(data.wishlisted ? "Saved to wishlist" : "Removed from wishlist");
      }
    },
    [showToast]
  );

  return (
    <Ctx.Provider
      value={{
        cartItems,
        cartCount,
        cartSubtotal,
        cartSavings,
        wishlistIds,
        wishlistLoaded,
        addToCart,
        updateCartQty,
        removeCartItem,
        refreshCart,
        toggleWishlist,
        showToast,
      }}
    >
      {children}
      {/* Floating Toasts */}
      <div className="fixed bottom-20 md:bottom-5 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl px-4 py-2.5 text-sm font-semibold shadow-lg text-white transition-all ${
              t.type === "error" ? "bg-destructive" : "bg-primary-deep"
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useStorefront() {
  const ctx = React.useContext(Ctx);
  if (!ctx) throw new Error("useStorefront must be inside StorefrontProvider");
  return ctx;
}
