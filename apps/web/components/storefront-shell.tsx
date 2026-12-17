import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import Script from "next/script";
import { GoogleTagManager } from "@next/third-parties/google";
import { prisma } from "@aquacare/db";
import { getCurrentCustomer } from "@/lib/auth";
import { StorefrontProvider } from "@/components/storefront-context";
import { CustomCursor } from "@/components/custom-cursor";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FloatingContactBar } from "@/components/floating-contact-bar";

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
      <GoogleTagManager gtmId="GTM-TDPRCXDN" />
      <CustomCursor />
      <Suspense fallback={<SiteHeader customer={null} />}>
        <HeaderWithCustomer />
      </Suspense>
      <main className="flex-1 flex flex-col">{children}</main>
      <Suspense fallback={<SiteFooter />}>
        <FooterWithSettings />
      </Suspense>
      <FloatingContactBar />
      <Script id="microsoft-clarity" strategy="afterInteractive">
        {`(function(c,l,a,r,i,t,y){
          c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
          t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
          y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
        })(window, document, "clarity", "script", "zi51hmrmxh");`}
      </Script>
    </StorefrontProvider>
  );
}
