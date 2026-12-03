import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { Award, CheckCircle2, ShieldCheck, Wrench } from "lucide-react";
import { prisma } from "@aquacare/db";
import { StorefrontShell } from "@/components/storefront-shell";
import { ContentPageSkeleton } from "@/components/page-skeletons";

export const metadata: Metadata = {
  title: "About Us | Aqua Care Hi-Tech Systems",
  description:
    "Learn about Aqua Care Hi-Tech Systems (est. 2008, Chennai) — authorized distributor and specialist store for RO, UV, Alkaline & Commercial water purifiers.",
};

async function AboutContent() {
  await connection();
  const page = await prisma.cmsPage.findUnique({ where: { slug: "about" } });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 w-full space-y-8">
      <div className="aqua-card p-8 sm:p-10 space-y-5">
        <span className="inline-flex rounded-full bg-secondary px-3 py-1 text-xs font-bold text-primary">
          Established 2008 · Chennai, India
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          {page?.title || "About Aqua Care Hi-Tech Systems"}
        </h1>
        <div className="space-y-4 text-base text-foreground/85 leading-relaxed whitespace-pre-line">
          {page?.content}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: CheckCircle2, title: "100% Authentic", desc: "Factory-sealed purifiers directly from authorized brand channels." },
          { icon: Wrench, title: "Certified Technicians", desc: "Standard installation & periodic TDS calibration support." },
          { icon: Award, title: "9+ Leading Brands", desc: "Aquaguard, KENT, Pureit, A.O. Smith, Livpure, Atomberg & more." },
          { icon: ShieldCheck, title: "GST & Warranty", desc: "Every order includes an official GST invoice and manufacturer warranty." },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="aqua-card p-5 space-y-2">
              <Icon className="size-6 text-primary" />
              <h2 className="font-bold text-base">{item.title}</h2>
              <p className="text-xs text-muted-foreground">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <Link
          href="/shop"
          className="inline-flex rounded-full bg-primary px-7 py-3 text-sm font-bold text-white hover:bg-primary-hover"
        >
          Explore Water Purifiers →
        </Link>
      </div>
    </div>
  );
}

export default function AboutPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<ContentPageSkeleton />}>
        <AboutContent />
      </Suspense>
    </StorefrontShell>
  );
}
