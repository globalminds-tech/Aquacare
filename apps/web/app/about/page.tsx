import { Suspense } from "react";
import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront-shell";
import { ContentPageSkeleton } from "@/components/page-skeletons";
import { AboutContent } from "@/components/about-content";

export const metadata: Metadata = {
  title: "About Us | Aqua Care Hi-Tech System",
  description:
    "Learn about Aqua Care Hi-Tech System (est. 2008, Chennai) — authorized distributor and specialist store for RO, UV, Alkaline & Commercial water purifiers.",
};

export default function AboutPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<ContentPageSkeleton />}>
        <AboutContent />
      </Suspense>
    </StorefrontShell>
  );
}
