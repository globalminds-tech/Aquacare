import { prisma } from "@aquacare/db";
import { AdminPageShell, AdminTableSkeleton } from "@/components/admin-page-shell";
import { MessagesClient } from "@/components/messages-client";
import { requireStaffOrAdmin } from "@/lib/auth";

async function MessagesContent() {
  await requireStaffOrAdmin();
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <MessagesClient
      initialMessages={messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))}
    />
  );
}

export default function MessagesPage() {
  return (
    <AdminPageShell skeleton={<AdminTableSkeleton />}>
      <MessagesContent />
    </AdminPageShell>
  );
}
