"use client";

import * as React from "react";
import { MessageSquare } from "lucide-react";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { Select } from "@aquacare/ui/components/ui/select";

type ContactMsg = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: "NEW" | "READ" | "REPLIED" | "ARCHIVED";
  createdAt: string;
};

export function MessagesClient({
  initialMessages,
}: {
  initialMessages: ContactMsg[];
}) {
  const [messages, setMessages] = React.useState(initialMessages);

  async function updateStatus(id: string, status: ContactMsg["status"]) {
    const res = await fetch("/api/cms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: "contact_status", id, status }),
    });
    if (res.ok) {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Contact Inbox</h1>
        <p className="text-sm text-muted-foreground">
          Manage customer inquiries from the public Contact page.
        </p>
      </div>

      <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MessageSquare className="size-4 text-primary" />
              Contact Messages ({messages.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {messages.map((m) => (
              <div key={m.id} className="rounded-xl border border-border p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">{m.subject}</p>
                    <p className="text-xs text-muted-foreground">
                      {[m.name, m.email, m.phone].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={m.status === "NEW" ? "destructive" : m.status === "REPLIED" ? "success" : "aqua"}>
                      {m.status}
                    </Badge>
                    <Select
                      value={m.status}
                      onChange={(e) => updateStatus(m.id, e.target.value as ContactMsg["status"])}
                      className="h-8 text-xs w-32"
                    >
                      <option value="NEW">NEW</option>
                      <option value="READ">READ</option>
                      <option value="REPLIED">REPLIED</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </Select>
                  </div>
                </div>
                <p className="text-sm text-foreground/90">{m.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>
    </div>
  );
}
