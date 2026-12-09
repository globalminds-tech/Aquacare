import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Calendar,
  Droplet,
  Globe,
  Headphones,
  Layers,
  Mail,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
  Tag,
  Truck,
  Users,
} from "lucide-react";
import { prisma } from "@aquacare/db";
import { StorefrontShell } from "@/components/storefront-shell";
import { ContentPageSkeleton } from "@/components/page-skeletons";
import { getSiteSettingsMap } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "About Us | Aqua Care Hi-Tech System",
  description:
    "Learn about Aqua Care Hi-Tech System (est. 2008, Chennai) — authorized distributor and specialist store for RO, UV, Alkaline & Commercial water purifiers.",
};

function SectionHeading({ title }: { title: string }) {
  return (
    <div className="flex items-center justify-center gap-4">
      <span className="h-px flex-1 max-w-28 bg-gradient-to-r from-transparent to-sky-400/70" />
      <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground text-center">
        {title}
      </h2>
      <span className="h-px flex-1 max-w-28 bg-gradient-to-l from-transparent to-sky-400/70" />
    </div>
  );
}

async function AboutContent() {
  await connection();
  const [brands, settings] = await Promise.all([
    prisma.brand.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true },
    }),
    getSiteSettingsMap(),
  ]);

  const company = settings.company;
  const companyName = (company?.name || "Aqua Care Hi-Tech System").replace(
    /\bSystems\b/gi,
    "System"
  );
  const phone = company?.phonePrimary || "+91 7810002366";
  const email = company?.email || "aquacarehs@gmail.com";
  const locationLabel = company?.address || "Head Office – Adambakkam, Chennai";

  const stats = [
    { icon: Calendar, value: "2008", label: "Since", reverse: true },
    { icon: Users, value: "4 Lakh+", label: "Happy Customers", reverse: false },
    { icon: Layers, value: "130+", label: "Purifier Models", reverse: false },
    { icon: Award, value: `${brands.length || 8}`, label: "Leading Brands", reverse: false },
  ];

  const reasons = [
    { icon: ShieldCheck, title: "Genuine Products Only" },
    { icon: Tag, title: "Competitive Prices" },
    { icon: Truck, title: "Free Delivery & Installation" },
    { icon: Shield, title: "1-Year Warranty & Unlimited Free Service" },
  ];

  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-[#e4f4ff] via-[#f7fbff] to-[#eaf6ff]">
      {/* Top Soft Wave Accent with Smooth Bottom Fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-64 sm:h-72 overflow-hidden"
        style={{
          maskImage: "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.65) 48%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.65) 48%, rgba(0,0,0,0) 100%)",
        }}
      >
        <div
          className="h-full w-full bg-cover bg-top opacity-50 blur-[1.5px] scale-[1.02]"
          style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 w-full space-y-10 sm:space-y-12">
        {/* Page Title */}
        <div className="text-center space-y-3">
          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight text-foreground">
            About Aqua Care
          </h1>
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1.5px] w-20 sm:w-28 bg-gradient-to-r from-transparent to-sky-500/80" />
            <Droplet className="size-5 text-sky-500 fill-sky-100" />
            <span className="h-[1.5px] w-20 sm:w-28 bg-gradient-to-l from-transparent to-sky-500/80" />
          </div>
        </div>

        {/* Intro Split Section */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-center">
          <div className="md:col-span-4">
            <div className="aspect-[3/2] w-full rounded-2xl overflow-hidden shadow-md">
              <img
                src="/images/about-droplet.jpg"
                alt="Pure drinking water droplet"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
          <div className="md:col-span-8 md:border-l-2 md:border-sky-400/60 md:pl-8 space-y-3">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {companyName}
            </h2>
            <p className="text-sm sm:text-base text-foreground/80 leading-relaxed">
              {companyName} is a Chennai-based water purifier specialist serving customers since 2008. We bring leading purifier brands and 130+ models together, helping customers choose the right solution for their water source, family size, usage and budget.
            </p>
          </div>
        </div>

        {/* 4 Key Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="rounded-2xl bg-white/95 border border-sky-200/80 shadow-[0_8px_24px_-10px_rgba(14,165,233,0.28)] px-5 py-4 flex items-center justify-center gap-3.5"
              >
                <Icon className="size-8 text-sky-500 shrink-0 stroke-[1.75]" />
                <div className="leading-tight">
                  {stat.reverse ? (
                    <>
                      <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                      <p className="text-xl sm:text-2xl font-extrabold text-foreground">
                        {stat.value}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-xl sm:text-2xl font-extrabold text-foreground">
                        {stat.value}
                      </p>
                      <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Why Choose Aqua Care? */}
        <section className="space-y-6">
          <SectionHeading title="Why Choose Aqua Care?" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {reasons.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white/95 border border-sky-200/80 shadow-[0_8px_24px_-10px_rgba(14,165,233,0.25)] px-5 py-6 flex flex-col items-center text-center gap-3"
                >
                  <Icon className="size-9 text-sky-500 stroke-[1.75]" />
                  <h3 className="font-bold text-sm sm:text-base text-foreground leading-snug">
                    {item.title}
                  </h3>
                </div>
              );
            })}
          </div>
        </section>

        {/* Our Brands */}
        <section className="space-y-6">
          <SectionHeading title="Our Brands" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-5 gap-3">
            {brands.map((b) => (
              <Link
                key={b.id}
                href={`/brands/${b.slug}`}
                className="rounded-xl bg-white/95 border border-sky-200/80 shadow-xs px-4 py-3 text-center text-sm font-extrabold text-foreground hover:border-primary hover:text-primary hover:shadow-md transition-all truncate"
              >
                {b.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Expert Help Water-Wave Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#01127E] via-[#0B59C8] to-[#0EA5E9] text-white shadow-xl px-6 py-6 sm:px-8 sm:py-7 flex flex-col md:flex-row items-center justify-between gap-5">
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-10 text-white/10"
          >
            <path
              fill="currentColor"
              d="M0,45 C250,95 450,5 700,55 C950,95 1100,25 1200,45 L1200,100 L0,100 Z"
            />
          </svg>

          <div className="relative z-10 flex items-center gap-4 text-center md:text-left flex-col sm:flex-row">
            <div className="flex size-12 items-center justify-center rounded-full bg-white/15 border border-white/25 shrink-0">
              <Headphones className="size-6 text-white" />
            </div>
            <div className="space-y-1">
              <h2 className="text-lg sm:text-xl font-extrabold">
                Not Sure Which Purifier Is Right for You?
              </h2>
              <p className="text-xs sm:text-sm text-sky-100">
                Get free expert guidance for your water source, family size and budget.
              </p>
            </div>
          </div>

          <Link
            href="/contact"
            className="relative z-10 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-foreground shadow-md hover:bg-sky-50 transition-colors shrink-0"
          >
            <span>Talk to an Expert</span>
            <ArrowRight className="size-4 text-primary" />
          </Link>
        </div>

        {/* Contact Info Strip */}
        <div className="pt-2 border-t border-sky-200/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-0 sm:divide-x divide-sky-200/80 text-xs sm:text-sm font-semibold text-foreground">
          <a
            href={`tel:${phone.replace(/[^+\d]/g, "")}`}
            className="flex items-center justify-center gap-2 px-3 py-1 hover:text-primary transition-colors"
          >
            <Phone className="size-4 text-primary shrink-0" />
            <span>{phone}</span>
          </a>
          <a
            href={`mailto:${email}`}
            className="flex items-center justify-center gap-2 px-3 py-1 hover:text-primary transition-colors"
          >
            <Mail className="size-4 text-primary shrink-0" />
            <span>{email}</span>
          </a>
          <div className="flex items-center justify-center gap-2 px-3 py-1 text-center">
            <MapPin className="size-4 text-primary shrink-0" />
            <span className="line-clamp-2">{locationLabel}</span>
          </div>
          <a
            href="https://www.aquacareshop.com"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2 px-3 py-1 hover:text-primary transition-colors"
          >
            <Globe className="size-4 text-primary shrink-0" />
            <span>www.aquacareshop.com</span>
          </a>
        </div>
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
