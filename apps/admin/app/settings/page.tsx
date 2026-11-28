import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { isR2Configured } from "@aquacare/storage";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { SettingsClient } from "@/components/settings-client";
import { requireAdminOnly } from "@/lib/auth";

async function SettingsContent() {
  const user = await requireAdminOnly();
  const rows = await prisma.siteSetting.findMany();
  const map = new Map(rows.map((r) => [r.key, r.value as Record<string, unknown>]));

  return (
    <AdminShell user={user}>
      <SettingsClient
        company={(map.get("company") || {}) as Record<string, string>}
        commerce={(map.get("commerce") || {}) as Record<string, number | string>}
        r2Configured={isR2Configured()}
      />
    </AdminShell>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <SettingsContent />
    </Suspense>
  );
}
