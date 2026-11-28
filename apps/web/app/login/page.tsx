import { StorefrontShell } from "@/components/storefront-shell";
import { LoginClient } from "@/components/login-client";

export default function CustomerLoginPage() {
  return (
    <StorefrontShell>
      <LoginClient />
    </StorefrontShell>
  );
}
