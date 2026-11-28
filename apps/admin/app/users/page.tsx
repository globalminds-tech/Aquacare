import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { UsersAuditClient } from "@/components/users-client";
import { requireAdminOnly } from "@/lib/auth";

async function UsersContent() {
  const user = await requireAdminOnly();
  const [admins, logs] = await Promise.all([
    prisma.user.findMany({
      where: { role: "ADMIN" },
      select: { id: true, name: true, email: true, role: true, isActive: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.auditLog.findMany({
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "desc" },
      take: 40,
    }),
  ]);

  return (
    <AdminShell user={user}>
      <UsersAuditClient
        initialAdmins={admins}
        logs={logs.map((l) => ({ ...l, createdAt: l.createdAt.toISOString() }))}
      />
    </AdminShell>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <UsersContent />
    </Suspense>
  );
}
