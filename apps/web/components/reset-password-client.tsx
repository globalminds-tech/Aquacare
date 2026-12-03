"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";

export function ResetPasswordClient({ token }: { token: string }) {
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Could not reset password");
        return;
      }
      setDone(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14 w-full">
      <div className="aqua-card p-6 sm:p-8 space-y-5">
        <h1 className="text-2xl font-extrabold">Set a New Password</h1>

        {!token ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-destructive/10 p-3 text-xs font-semibold text-destructive">
              Reset token is missing. Please request a new password reset link.
            </div>
            <Link href="/login">
              <Button className="w-full rounded-full font-bold">Go to Sign In</Button>
            </Link>
          </div>
        ) : done ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-800">
              Your password has been updated successfully. You can now sign in with your new password.
            </div>
            <Link href="/login">
              <Button className="w-full rounded-full font-bold">Sign In Now</Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-3.5">
            {error && (
              <div className="rounded-xl bg-destructive/10 p-3 text-xs font-semibold text-destructive">
                {error}
              </div>
            )}
            <div className="space-y-1">
              <Label>New Password</Label>
              <Input
                required
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label>Confirm Password</Label>
              <Input
                required
                type="password"
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full h-11 rounded-full font-bold">
              {loading ? "Updating..." : "Update Password"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
