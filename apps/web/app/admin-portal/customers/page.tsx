import { prisma } from "@aquacare/db";
import { AdminPageShell, AdminTableSkeleton } from "@/components/admin/admin-page-shell";
import { CustomersManager, type CustomerItem } from "@/components/admin/customers-manager";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function CustomersContent() {
  await requireStaffOrAdmin();
  const customers = await prisma.user.findMany({
    where: { role: "CUSTOMER" },
    include: {
      orders: {
        select: {
          id: true,
          orderNumber: true,
          grandTotal: true,
          status: true,
          paymentMethod: true,
          paymentStatus: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
      addresses: {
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
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serialized: CustomerItem[] = customers.map((c) => ({
    id: c.id,
    name: c.name,
    email: c.email,
    phone: c.phone,
    isActive: c.isActive,
    emailVerifiedAt: c.emailVerifiedAt ? c.emailVerifiedAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
    orders: c.orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      grandTotal: Number(o.grandTotal),
      status: o.status,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      createdAt: o.createdAt.toISOString(),
    })),
    addresses: c.addresses,
  }));

  return <CustomersManager customers={serialized} />;
}

export default function CustomersPage() {
  return (
    <AdminPageShell skeleton={<AdminTableSkeleton />}>
      <CustomersContent />
    </AdminPageShell>
  );
}
