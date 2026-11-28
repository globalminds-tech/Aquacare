import Link from "next/link";
import { Droplets } from "lucide-react";
import { StorefrontShell } from "@/components/storefront-shell";

export default function NotFoundPage() {
  return (
    <StorefrontShell>
      <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
        <Droplets className="size-14 text-primary/40 mx-auto" />
        <h1 className="text-4xl font-extrabold text-primary">404</h1>
        <p className="text-lg font-bold">Page Not Found</p>
        <p className="text-sm text-muted-foreground">
          The water purifier or page you are looking for may have moved.
        </p>
        <Link
          href="/shop"
          className="inline-flex rounded-full bg-primary px-6 py-2.5 text-sm font-bold text-white"
        >
          Browse Water Purifiers
        </Link>
      </div>
    </StorefrontShell>
  );
}
