import { StorefrontShell } from "@/components/storefront-shell";
import { TrackOrderClient } from "@/components/track-order-client";

export default function TrackOrderPage() {
  return (
    <StorefrontShell>
      <TrackOrderClient />
    </StorefrontShell>
  );
}
