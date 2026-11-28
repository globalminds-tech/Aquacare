import { Suspense } from "react";
import { prisma } from "@aquacare/db";
import { Skeleton } from "@aquacare/ui/components/ui/skeleton";
import { AdminShell } from "@/components/admin-shell";
import { MessagesClient } from "@/components/messages-client";
import { requireStaffOrAdmin } from "@/lib/auth";

async function MessagesContent() {
  const user = await requireStaffOrAdmin();
  const [messages, subscribers] = await Promise.all([
    prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <AdminShell user={user}>
      <MessagesClient
        initialMessages={messages.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))}
        subscribers={subscribers.map((s) => ({ ...s, createdAt: s.createdAt.toISOString() }))}
      />
    </AdminShell>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-8"><Skeleton className="h-64 w-full" /></div>}>
      <MessagesContent />
    </Suspense>
  );
}
