import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { prisma } from "@aquacare/db";
import { getCurrentCustomer } from "@/lib/auth";
import { StorefrontProvider } from "@/components/storefront-context";
import { CustomCursor } from "@/components/custom-cursor";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

async function getCachedCompanySettings(): Promise<Record<string, string>> {
  "use cache";
  cacheLife("minutes");
  const row = await prisma.siteSetting.findUnique({ where: { key: "company" } });
  return ((row?.value as Record<string, string> | null) ?? {});
}

async function HeaderWithCustomer() {
  await connection();
  const [customer, company] = await Promise.all([
    getCurrentCustomer(),
    getCachedCompanySettings(),
  ]);
  return <SiteHeader customer={customer} company={company} />;
}

async function FooterWithSettings() {
  "use cache";
  cacheLife("minutes");
  const company = await getCachedCompanySettings();
  return <SiteFooter company={company} year={new Date().getFullYear()} />;
}

/**
 * Keeps the storefront header fixed outside the inner page Suspense boundary
 * so page skeletons render only inside the main content area.
 */
export function StorefrontShell({ children }: { children: React.ReactNode }) {
  return (
    <StorefrontProvider>
      <CustomCursor />
      <Suspense fallback={<SiteHeader customer={null} />}>
        <HeaderWithCustomer />
      </Suspense>
      <main className="flex-1 flex flex-col">{children}</main>
      <Suspense fallback={<SiteFooter />}>
        <FooterWithSettings />
      </Suspense>
    </StorefrontProvider>
  );
}
