import { connection } from "next/server";
import Link from "next/link";
import {
  ArrowRight,
  Droplet,
  Globe,
  Headphones,
  Mail,
  MapPin,
  Phone,
  Shield,
  ShieldCheck,
  Tag,
  Truck,
} from "lucide-react";
import { prisma } from "@aquacare/db";
import { AboutIntroSplit, AboutStatsGrid } from "@/components/about-intro-stats";
import { getSiteSettingsMap } from "@/lib/catalog";

type BrandSummary = { id: string; name: string; slug: string };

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

/**
 * Shared About Us sections rendered standalone on /about and below Contact Us on /contact.
 * When embedded, the intro + 4 key stats sit inside the top Contact sidebar so only lower sections render here.
 */
export async function AboutContent({
  company: providedCompany,
  brands: providedBrands,
  embedded = false,
}: {
  company?: Record<string, string>;
  brands?: BrandSummary[];
  embedded?: boolean;
}) {
  await connection();
  const [fetchedBrands, settings] = await Promise.all([
    providedBrands
      ? Promise.resolve(null)
      : prisma.brand.findMany({
          where: { isActive: true },
          orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
          select: { id: true, name: true, slug: true },
        }),
    providedCompany ? Promise.resolve(null) : getSiteSettingsMap(),
  ]);

  const brands = providedBrands ?? fetchedBrands ?? [];
  const company = providedCompany ?? settings?.company;
  const companyName = (company?.name || "Aqua Care Hi-Tech System").replace(
    /\bSystems\b/gi,
    "System"
  );
  const phone = company?.phonePrimary || "+91 7810002366";
  const email = company?.email || "aquacarehs@gmail.com";
  const locationLabel = company?.address || "Head Office – Adambakkam, Chennai";

  const reasons = [
    { icon: ShieldCheck, title: "Genuine Products Only" },
    { icon: Tag, title: "Competitive Prices" },
    { icon: Truck, title: "Free Delivery & Installation" },
    { icon: Shield, title: "1-Year Warranty & Unlimited Free Service" },
  ];

  const innerContent = (
    <>
      {!embedded && (
        <>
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

          <AboutIntroSplit companyName={companyName} />
          <AboutStatsGrid brandCount={brands.length} />
        </>
      )}

      {/* Why Choose Aqua Care? */}
      <section className="space-y-6">
        <SectionHeading title="Why Choose Aqua Care?" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {reasons.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="h-full rounded-2xl bg-white/95 border border-sky-200/80 shadow-[0_8px_24px_-10px_rgba(14,165,233,0.25)] px-5 py-6 flex flex-col items-center justify-center text-center gap-3"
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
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
          href={embedded ? "#contact-form" : "/contact"}
          className="relative z-10 inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-bold text-foreground shadow-md hover:bg-sky-50 transition-colors shrink-0"
        >
          <span>Talk to an Expert</span>
          <ArrowRight className="size-4 text-primary" />
        </Link>
      </div>

      {/* Contact Info Strip */}
      <div className="pt-4 border-t border-sky-200/70 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-y-3 gap-x-4 lg:gap-0 lg:divide-x divide-sky-200/80 text-xs sm:text-sm font-semibold text-foreground">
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
    </>
  );

  if (embedded) {
    return (
      <div id="about-us" className="space-y-8 sm:space-y-10">
        {innerContent}
      </div>
    );
  }

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#e4f4ff] via-[#f7fbff] to-[#eaf6ff]">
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
        {innerContent}
      </div>
    </section>
  );
}
