"use client";

import * as React from "react";
import { Download, Mail, MessageSquare } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { Select } from "@aquacare/ui/components/ui/select";
import { downloadCsvFile, toCsv } from "@/lib/csv";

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

type SubRow = {
  id: string;
  email: string;
  isActive: boolean;
  createdAt: string;
};

export function MessagesClient({
  initialMessages,
  subscribers,
}: {
  initialMessages: ContactMsg[];
  subscribers: SubRow[];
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
        <h1 className="text-2xl font-bold tracking-tight">Contact Inbox & Newsletter</h1>
        <p className="text-sm text-muted-foreground">
          Manage customer inquiries from the public Contact page and export newsletter subscribers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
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
                      {m.name} · {m.email} {m.phone ? `· ${m.phone}` : ""}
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

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Mail className="size-4 text-success" />
              Subscribers ({subscribers.length})
            </CardTitle>
            <Button
              size="xs"
              variant="outline"
              onClick={() =>
                downloadCsvFile(
                  "aquacare-subscribers.csv",
                  toCsv(["Email", "Active", "Joined"], subscribers.map((s) => [s.email, s.isActive, s.createdAt]))
                )
              }
            >
              <Download className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {subscribers.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl border border-border px-3 py-2 text-xs">
                <span className="truncate font-medium">{s.email}</span>
                <Badge variant={s.isActive ? "success" : "outline"}>
                  {s.isActive ? "Active" : "Unsub"}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
