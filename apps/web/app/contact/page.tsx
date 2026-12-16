import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { prisma } from "@aquacare/db";
import { StorefrontShell } from "@/components/storefront-shell";
import { ContentPageSkeleton } from "@/components/page-skeletons";
import { ContactClient } from "@/components/contact-client";
import { AboutContent } from "@/components/about-content";
import { getSiteSettingsMap } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Contact Us | Service, Installation & Support",
  description:
    "Contact Aqua Care Hi-Tech System in Chennai for water purifier sales, free installation, commercial RO inquiries and filter maintenance.",
};

async function ContactContent() {
  await connection();
  const [brands, settings] = await Promise.all([
    prisma.brand.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    getSiteSettingsMap(),
  ]);

  return (
    <ContactClient company={settings.company} brandCount={brands.length}>
      <AboutContent company={settings.company} brands={brands} embedded />
    </ContactClient>
  );
}

export default function ContactPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<ContentPageSkeleton />}>
        <ContactContent />
      </Suspense>
    </StorefrontShell>
  );
}
