import { prisma } from "@aquacare/db";
import { AdminCardsSkeleton, AdminPageShell } from "@/components/admin/admin-page-shell";
import { SettingsClient } from "@/components/admin/settings-client";
import { requireAdminOnly } from "@/lib/admin-auth";

async function SettingsContent() {
  await requireAdminOnly();
  const rows = await prisma.siteSetting.findMany();
  const map = new Map(rows.map((r) => [r.key, r.value as Record<string, unknown>]));

  return (
    <SettingsClient
      company={(map.get("company") || {}) as Record<string, string>}
      commerce={(map.get("commerce") || {}) as Record<string, number | string>}
    />
  );
}

export default function SettingsPage() {
  return (
    <AdminPageShell skeleton={<AdminCardsSkeleton />}>
      <SettingsContent />
    </AdminPageShell>
  );
}
