import { Suspense } from "react";
import { StorefrontShell } from "@/components/storefront-shell";
import { ResetPasswordClient } from "@/components/reset-password-client";
import { AccountSkeleton } from "@/components/page-skeletons";

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const sp = await searchParams;
  return <ResetPasswordClient token={sp.token || ""} />;
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <StorefrontShell>
      <Suspense fallback={<AccountSkeleton />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </StorefrontShell>
  );
}
