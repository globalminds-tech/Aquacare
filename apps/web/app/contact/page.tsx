import { Suspense } from "react";
import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront-shell";
import { ContentPageSkeleton } from "@/components/page-skeletons";
import { ContactClient } from "@/components/contact-client";
import { getSiteSettingsMap } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Contact Us | Service, Installation & Support",
  description:
    "Contact Aqua Care Hi-Tech Systems in Chennai for water purifier sales, free installation, commercial RO inquiries and filter maintenance.",
};

async function ContactContent() {
  const settings = await getSiteSettingsMap();
  return <ContactClient company={settings.company} />;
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
