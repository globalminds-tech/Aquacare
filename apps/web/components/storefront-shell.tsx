import { Suspense } from "react";
import { getCurrentCustomer } from "@/lib/auth";
import { getSiteSettingsMap } from "@/lib/catalog";
import { StorefrontProvider } from "@/components/storefront-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

async function HeaderWithCustomer() {
  const customer = await getCurrentCustomer();
  return <SiteHeader customer={customer} />;
}

async function FooterWithSettings() {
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
      <Suspense fallback={<SiteHeader customer={null} />}>
        <HeaderWithCustomer />
      </Suspense>
      <div className="flex-1 flex flex-col">{children}</div>
      <Suspense fallback={<SiteFooter />}>
        <FooterWithSettings />
      </Suspense>
    </StorefrontProvider>
  );
}
