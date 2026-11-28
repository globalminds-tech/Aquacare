"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";

export function TrackOrderClient() {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = React.useState("AQC-2026-1001");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (orderNumber.trim()) {
      router.push(`/orders/${encodeURIComponent(orderNumber.trim())}`);
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-16 w-full">
      <div className="aqua-card p-8 space-y-5 text-center">
        <h1 className="text-2xl font-extrabold">Track Your Purifier Order</h1>
        <p className="text-sm text-muted-foreground">
          Enter your AquaCare order number to check live dispatch, courier AWB &amp; installation status.
        </p>
        <form onSubmit={submit} className="flex gap-2">
          <Input
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            placeholder="e.g. AQC-2026-1001"
            className="font-mono"
          />
          <Button type="submit" className="gap-1.5">
            <Search className="size-4" /> Track
          </Button>
        </form>
      </div>
    </div>
  );
}
