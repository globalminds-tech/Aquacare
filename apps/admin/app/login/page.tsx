"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import {
  EMAIL_HTML_PATTERN,
  EMAIL_VALIDATION_MESSAGE,
  isValidEmail,
  normalizeEmail,
} from "@aquacare/ui/lib/validation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@aquacare/ui/components/ui/card";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const normalizedEmail = normalizeEmail(email);
    if (!isValidEmail(normalizedEmail)) {
      setError(EMAIL_VALIDATION_MESSAGE);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        setLoading(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while signing in");
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4 aqua-hero-gradient">
      <div className="w-full max-w-md space-y-5">
        <div className="flex flex-col items-center text-center gap-3">
          <div className="rounded-2xl bg-white px-5 py-3 shadow-sm border border-border">
            <img
              src="/logo.png"
              alt="AquaCareShop.com Logo"
              className="h-12 w-auto object-contain"
            />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="size-3.5" />
            Protected Admin & Operations Portal
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Sign in to AquaCare Admin</CardTitle>
            <CardDescription>
              Manage water purifiers, inventory ledgers, orders &amp; offers.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm font-medium text-destructive">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email">Work Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    required
                    pattern={EMAIL_HTML_PATTERN}
                    title={EMAIL_VALIDATION_MESSAGE}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    placeholder="Enter your work email"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl text-sm font-semibold"
              >
                {loading ? "Signing in..." : "Sign In to Console"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
