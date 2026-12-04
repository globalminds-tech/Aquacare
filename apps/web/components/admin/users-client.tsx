"use client";

import * as React from "react";
import { Shield, UserPlus } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";

type AdminRow = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "CUSTOMER";
  isActive: boolean;
};

type LogRow = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  user: { name: string; email: string } | null;
};

export function UsersAuditClient({
  initialAdmins,
  logs,
}: {
  initialAdmins: AdminRow[];
  logs: LogRow[];
}) {
  const [admins, setAdmins] = React.useState(initialAdmins);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");

  async function createAdmin(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const d = await res.json();
    if (!res.ok) {
      alert(d.error || "Failed to create admin user");
      return;
    }
    setAdmins((prev) => [d.user, ...prev]);
    setName("");
    setEmail("");
    setPassword("");
  }

  async function toggleActive(u: AdminRow) {
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    if (res.ok) {
      setAdmins((prev) => prev.map((x) => (x.id === u.id ? { ...x, isActive: !u.isActive } : x)));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Admins &amp; Audit Trail</h1>
        <p className="text-sm text-muted-foreground">Admin account management and immutable action logs.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <UserPlus className="size-4 text-primary" />
              Add Admin User
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={createAdmin} className="space-y-3">
              <Input required placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input required type="email" placeholder="Work Email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <Button type="submit">Create Admin Account</Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="size-4 text-success" />
              Administrators
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {admins.map((u) => (
              <div key={u.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-sm">
                <div>
                  <p className="font-semibold">{u.name}</p>
                  <p className="text-xs text-muted-foreground">{u.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="default">{u.role}</Badge>
                  <button type="button" onClick={() => toggleActive(u)}>
                    <Badge variant={u.isActive ? "success" : "destructive"}>
                      {u.isActive ? "Active" : "Disabled"}
                    </Badge>
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Audit Log (Latest 40 Actions)</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-left uppercase text-muted-foreground">
                <th className="py-2 px-2">Time</th>
                <th className="py-2 px-2">Actor</th>
                <th className="py-2 px-2">Action</th>
                <th className="py-2 px-2">Entity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 px-2">{new Date(l.createdAt).toLocaleString("en-IN")}</td>
                  <td className="py-2 px-2 font-medium">{l.user?.name || "System"}</td>
                  <td className="py-2 px-2 font-mono font-bold text-primary">{l.action}</td>
                  <td className="py-2 px-2">{l.entityType} {l.entityId ? `#${l.entityId.slice(0, 8)}` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
