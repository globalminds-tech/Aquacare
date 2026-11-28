"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, LogOut, MapPin, Package, User } from "lucide-react";
import { formatINR } from "@aquacare/ui/lib/format";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Button } from "@aquacare/ui/components/ui/button";

export function AccountClient({
  user,
  addresses,
  orders,
  wishlist,
}: {
  user: { name: string; email: string; phone: string | null };
  addresses: Array<{
    id: string;
    label: string;
    fullName: string;
    line1: string;
    city: string;
    state: string;
    pincode: string;
  }>;
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    grandTotal: number;
    createdAt: string;
  }>;
  wishlist: Array<{
    id: string;
    slug: string;
    name: string;
    sellingPrice: number;
    imageUrl: string;
  }>;
}) {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 w-full space-y-8">
      <div className="aqua-card p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-2xl bg-secondary p-3 text-primary">
            <User className="size-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">{user.name}</h1>
            <p className="text-xs text-muted-foreground">
              {user.email} {user.phone ? `· ${user.phone}` : ""}
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={logout} className="gap-1.5 rounded-full">
          <LogOut className="size-4" /> Sign Out
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="aqua-card p-6 space-y-4">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Package className="size-5 text-primary" /> Order History ({orders.length})
          </h2>
          {orders.length === 0 ? (
            <p className="text-sm text-muted-foreground">You haven&apos;t placed an order yet.</p>
          ) : (
            <div className="space-y-2.5">
              {orders.map((o) => (
                <Link
                  key={o.id}
                  href={`/orders/${o.orderNumber}`}
                  className="flex items-center justify-between rounded-xl border border-border p-3 hover:bg-secondary/50"
                >
                  <div>
                    <p className="font-mono font-bold text-sm text-primary">{o.orderNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(o.createdAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">{formatINR(o.grandTotal)}</p>
                    <Badge variant="aqua">{o.status}</Badge>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="aqua-card p-6 space-y-4">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <MapPin className="size-5 text-primary" /> Saved Addresses ({addresses.length})
          </h2>
          {addresses.length === 0 ? (
            <p className="text-sm text-muted-foreground">Addresses used at checkout are saved here.</p>
          ) : (
            <div className="space-y-2.5">
              {addresses.map((a) => (
                <div key={a.id} className="rounded-xl border border-border p-3 text-xs space-y-1">
                  <Badge variant="secondary">{a.label}</Badge>
                  <p className="font-bold text-sm">{a.fullName}</p>
                  <p className="text-muted-foreground">
                    {a.line1}, {a.city}, {a.state} - {a.pincode}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div id="wishlist" className="aqua-card p-6 space-y-4">
        <h2 className="text-lg font-extrabold flex items-center gap-2">
          <Heart className="size-5 text-destructive" /> Saved Wishlist ({wishlist.length})
        </h2>
        {wishlist.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tap the heart icon on any purifier to save it for later.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {wishlist.map((w) => (
              <Link
                key={w.id}
                href={`/products/${w.slug}`}
                className="flex items-center gap-3 rounded-xl border border-border p-3 hover:border-primary"
              >
                <img src={w.imageUrl} alt={w.name} className="size-14 rounded-lg object-contain bg-white border border-border" />
                <div className="min-w-0">
                  <p className="text-xs font-bold truncate">{w.name}</p>
                  <p className="text-sm font-extrabold text-primary">{formatINR(w.sellingPrice)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
