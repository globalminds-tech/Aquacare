"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";

export function LoginClient() {
  const router = useRouter();
  const [mode, setMode] = React.useState<"login" | "register">("login");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("priya.sharma@example.com");
  const [password, setPassword] = React.useState("Customer@123");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login" ? { email, password } : { name, phone, email, password }
        ),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Authentication failed");
        return;
      }
      router.push("/account");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-14 w-full">
      <div className="aqua-card p-6 sm:p-8 space-y-5">
        <div className="flex gap-2 rounded-full bg-muted p-1">
          <button
            type="button"
            onClick={() => setMode("login")}
            className={`flex-1 rounded-full py-2 text-xs font-bold ${mode === "login" ? "bg-primary text-white" : "text-muted-foreground"}`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className={`flex-1 rounded-full py-2 text-xs font-bold ${mode === "register" ? "bg-primary text-white" : "text-muted-foreground"}`}
          >
            Create Account
          </button>
        </div>

        <h1 className="text-2xl font-extrabold">
          {mode === "login" ? "Welcome Back" : "Create AquaCare Account"}
        </h1>

        <form onSubmit={onSubmit} className="space-y-3.5">
          {error && (
            <div className="rounded-xl bg-destructive/10 p-3 text-xs font-semibold text-destructive">
              {error}
            </div>
          )}

          {mode === "register" && (
            <>
              <div className="space-y-1">
                <Label>Full Name</Label>
                <Input required value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Mobile Number</Label>
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
            </>
          )}

          <div className="space-y-1">
            <Label>Email</Label>
            <Input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>

          <div className="space-y-1">
            <Label>Password</Label>
            <Input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          <Button type="submit" disabled={loading} className="w-full h-11 rounded-full font-bold">
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Register & Continue"}
          </Button>
        </form>

        {mode === "login" && (
          <div className="rounded-xl bg-secondary/70 p-3 text-xs text-muted-foreground">
            <p className="font-bold text-foreground">Demo Customer Account:</p>
            <p className="font-mono mt-0.5">priya.sharma@example.com / Customer@123</p>
          </div>
        )}
      </div>
    </div>
  );
}
