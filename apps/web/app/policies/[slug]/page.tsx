import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { StorefrontShell } from "@/components/storefront-shell";
import { getCachedPolicySeo } from "@/lib/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pg = await getCachedPolicySeo(slug);
  if (!pg) return { title: "Policy Page" };
  return {
    title: pg.metaTitle || pg.title,
    description: pg.metaDescription || pg.content.slice(0, 155),
  };
}

async function PolicyContent({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const page = await prisma.cmsPage.findUnique({ where: { slug, isPublished: true } });
  if (!page) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 w-full">
      <div className="aqua-card p-8 sm:p-10 space-y-5">
        <h1 className="text-3xl font-extrabold tracking-tight">{page.title}</h1>
        <p className="text-xs text-muted-foreground">
          Last updated: {page.updatedAt.toLocaleDateString("en-IN")} · Aqua Care Hi-Tech Systems
        </p>
        <div className="text-sm sm:text-base text-foreground/85 leading-relaxed whitespace-pre-line">
          {page.content}
        </div>
      </div>
    </div>
  );
}

export default function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <StorefrontShell>
      <Suspense fallback={<div className="max-w-4xl mx-auto p-8"><Skeleton className="h-64 w-full" /></div>}>
        <PolicyContent params={params} />
      </Suspense>
    </StorefrontShell>
  );
}
