"use client";

import * as React from "react";
import { Check, Star, X } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent } from "@aquacare/ui/components/ui/card";

type ReviewRow = {
  id: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  product: { name: string; sku: string };
};

export function ReviewsModerationClient({ initialReviews }: { initialReviews: ReviewRow[] }) {
  const [reviews, setReviews] = React.useState(initialReviews);

  async function moderate(id: string, status: "APPROVED" | "REJECTED") {
    const res = await fetch("/api/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Customer Reviews Moderation</h1>
        <p className="text-sm text-muted-foreground">
          Only approved reviews appear on public product pages.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm">{r.authorName}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-500 text-xs font-bold">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" />
                    {r.rating}/5
                  </span>
                  {r.isVerifiedPurchase && <Badge variant="success">Verified Purchase</Badge>}
                  <Badge variant={r.status === "APPROVED" ? "aqua" : r.status === "REJECTED" ? "destructive" : "warning"}>
                    {r.status}
                  </Badge>
                </div>
                <p className="text-xs font-medium text-primary">{r.product.name} ({r.product.sku})</p>
                {r.title && <p className="text-sm font-semibold">{r.title}</p>}
                <p className="text-sm text-muted-foreground">{r.comment}</p>
              </div>

              <div className="flex gap-2 shrink-0">
                <Button size="sm" variant="outline" onClick={() => moderate(r.id, "APPROVED")} className="gap-1 text-success">
                  <Check className="size-4" /> Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => moderate(r.id, "REJECTED")} className="gap-1 text-destructive">
                  <X className="size-4" /> Reject
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
