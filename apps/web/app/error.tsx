"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-background">
      <div className="aqua-card max-w-md w-full p-8 text-center space-y-4">
        <AlertTriangle className="size-12 text-amber-500 mx-auto" />
        <h1 className="text-2xl font-extrabold">Something went wrong</h1>
        <p className="text-sm text-muted-foreground">
          We encountered a temporary issue loading this page. Please try again.
        </p>
        <div className="flex justify-center gap-3">
          <Button onClick={reset} className="rounded-full">Try Again</Button>
          <Link href="/">
            <Button variant="outline" className="rounded-full">Go Home</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
