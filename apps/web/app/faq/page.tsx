import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { prisma } from "@aquacare/db";
import { StorefrontShell } from "@/components/storefront-shell";
import { ContentPageSkeleton } from "@/components/page-skeletons";

export const metadata: Metadata = {
  title: "Frequently Asked Questions (FAQs)",
  description:
    "Answers about RO vs UV+UF selection, input water TDS, free installation, GST invoicing, and filter replacement intervals.",
};

async function FaqContent() {
  await connection();
  const faqs = await prisma.faqItem.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 w-full space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Water Purifier FAQs</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Everything you need to know about choosing, installing &amp; maintaining your purifier.
        </p>
      </div>

      <div className="space-y-3">
        {faqs.map((f) => (
          <div key={f.id} className="aqua-card p-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">{f.category}</p>
            <h2 className="text-base font-bold text-foreground">{f.question}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{f.answer}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function FaqPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<ContentPageSkeleton />}>
        <FaqContent />
      </Suspense>
    </StorefrontShell>
  );
}
