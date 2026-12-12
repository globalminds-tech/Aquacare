import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentCustomer } from "@/lib/auth";
import { getSiteSettingsMap } from "@/lib/catalog";
import { StorefrontProvider } from "@/components/storefront-context";
import { CustomCursor } from "@/components/custom-cursor";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

async function HeaderWithCustomer() {
  await connection();
  const [customer, settings] = await Promise.all([
    getCurrentCustomer(),
    getSiteSettingsMap(),
  ]);
  return <SiteHeader customer={customer} company={settings.company} />;
}

async function FooterWithSettings() {
  await connection();
  const settings = await getSiteSettingsMap();
  return <SiteFooter company={settings.company} year={new Date().getFullYear()} />;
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
