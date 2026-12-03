import { Suspense } from "react";
import { getCurrentCustomer } from "@/lib/auth";
import { getSiteSettingsMap } from "@/lib/catalog";
import { StorefrontProvider } from "@/components/storefront-context";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

async function ShellInner({ children }: { children: React.ReactNode }) {
  const [customer, settings] = await Promise.all([
    getCurrentCustomer(),
    getSiteSettingsMap(),
  ]);

  return (
    <StorefrontProvider>
      <SiteHeader customer={customer} company={settings.company} />
      <div className="flex-1 flex flex-col">{children}</div>
      <SiteFooter company={settings.company} />
    </StorefrontProvider>
  );
}

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col">
          <div className="h-24 bg-white border-b border-border animate-pulse" />
          <div className="flex-1 p-8 max-w-7xl mx-auto w-full" />
        </div>
      }
    >
      <ShellInner>{children}</ShellInner>
    </Suspense>
  );
}
