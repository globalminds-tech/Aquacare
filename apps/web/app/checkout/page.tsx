import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@aquacare/db";
import { StorefrontShell } from "@/components/storefront-shell";
import { CheckoutSkeleton } from "@/components/page-skeletons";
import { CheckoutClient } from "@/components/checkout-client";
import { getCurrentCustomer } from "@/lib/auth";

async function CheckoutContent() {
  await connection();
  const customer = await getCurrentCustomer();
  const savedAddresses = customer
    ? await prisma.address.findMany({
        where: { userId: customer.id },
        orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
        select: {
          id: true,
          label: true,
          fullName: true,
          phone: true,
          line1: true,
          line2: true,
          city: true,
          state: true,
          pincode: true,
          isDefault: true,
        },
      })
    : [];

  return (
    <CheckoutClient
      customer={
        customer
          ? { name: customer.name, email: customer.email, phone: customer.phone }
          : null
      }
      savedAddresses={savedAddresses}
    />
  );
}

export default function CheckoutPage() {
  return (
    <StorefrontShell>
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutContent />
      </Suspense>
    </StorefrontShell>
  );
}
