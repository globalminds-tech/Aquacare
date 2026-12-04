"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Button } from "@aquacare/ui/components/ui/button";
import { ProductCard } from "@/components/product-card";
import { useStorefront } from "@/components/storefront-context";
import type { EnrichedProduct } from "@/lib/catalog";

export function WishlistClient({
  isSignedIn,
  initialProducts,
}: {
  isSignedIn: boolean;
  initialProducts: EnrichedProduct[];
}) {
  const { wishlistIds, wishlistLoaded } = useStorefront();

  const items = React.useMemo(() => {
    if (!wishlistLoaded) return initialProducts;
    return initialProducts.filter((p) => wishlistIds.includes(p.id));
  }, [initialProducts, wishlistIds, wishlistLoaded]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 w-full space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-destructive/10 p-2.5 text-destructive">
            <Heart className="size-6 fill-destructive" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">My Wishlist</h1>
              {isSignedIn && (
                <Badge variant="aqua">
                  {items.length} {items.length === 1 ? "Item" : "Items"}
                </Badge>
              )}
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Save your favorite water purifiers &amp; spares and add them to your cart anytime.
            </p>
          </div>
        </div>

        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-4 py-2 text-xs sm:text-sm font-bold text-primary hover:bg-primary hover:text-white transition-colors"
        >
          Continue Shopping <ArrowRight className="size-4" />
        </Link>
      </div>

      {!isSignedIn ? (
        <div className="aqua-card p-10 sm:p-14 text-center space-y-4 max-w-xl mx-auto">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-secondary text-primary">
            <Heart className="size-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-foreground">
              Sign in to view your saved wishlist
            </h2>
            <p className="text-sm text-muted-foreground">
              Sign in with your customer account to save water purifiers and access your wishlist
              from any device.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/login">
              <Button className="rounded-full px-6 font-bold">Sign In</Button>
            </Link>
            <Link href="/shop">
              <Button variant="outline" className="rounded-full px-6 font-bold">
                Browse Purifiers
              </Button>
            </Link>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="aqua-card p-10 sm:p-14 text-center space-y-4 max-w-xl mx-auto">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <Heart className="size-7" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-extrabold text-foreground">Your wishlist is empty</h2>
            <p className="text-sm text-muted-foreground">
              Tap the heart icon on any RO, UV, Alkaline purifier or spare part to save it here for
              later.
            </p>
          </div>
          <div className="pt-2">
            <Link href="/shop">
              <Button className="rounded-full px-6 font-bold gap-2">
                <ShoppingBag className="size-4" />
                Explore Water Purifiers
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
