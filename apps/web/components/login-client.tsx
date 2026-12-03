"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import {
  EMAIL_HTML_PATTERN,
  EMAIL_VALIDATION_MESSAGE,
  PHONE_HTML_PATTERN,
  PHONE_VALIDATION_MESSAGE,
  isValidEmail,
  isValidPhone,
  normalizeEmail,
} from "@aquacare/ui/lib/validation";

export function LoginClient() {
  const router = useRouter();
  const [mode, setMode] = React.useState<"login" | "register" | "forgot">("login");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  function switchMode(next: "login" | "register" | "forgot") {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const normalizedEmail = normalizeEmail(email);
    const trimmedPhone = phone.trim();

    if (!isValidEmail(normalizedEmail)) {
      setError(EMAIL_VALIDATION_MESSAGE);
      return;
    }

    if (mode === "register" && trimmedPhone && !isValidPhone(trimmedPhone)) {
      setError(PHONE_VALIDATION_MESSAGE);
      return;
    }

    setLoading(true);
    try {
      if (mode === "forgot") {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: normalizedEmail }),
        });
        const d = await res.json();
        if (!res.ok) {
          setError(d.error || "Could not send reset email");
          return;
        }
        setNotice(
          d.message || "If an account exists for that email, we've sent a password reset link."
        );
        return;
      }

      const res = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "login"
            ? { email: normalizedEmail, password }
            : { name: name.trim(), phone: trimmedPhone, email: normalizedEmail, password }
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
        {mode !== "forgot" && (
          <div className="flex gap-2 rounded-full bg-muted p-1">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`flex-1 rounded-full py-2 text-xs font-bold ${mode === "login" ? "bg-primary text-white" : "text-muted-foreground"}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`flex-1 rounded-full py-2 text-xs font-bold ${mode === "register" ? "bg-primary text-white" : "text-muted-foreground"}`}
            >
              Create Account
            </button>
          </div>
        )}

        <div>
          <h1 className="text-2xl font-extrabold">
            {mode === "login"
              ? "Welcome Back"
              : mode === "register"
              ? "Create AquaCare Account"
              : "Reset Password"}
          </h1>
          {mode === "forgot" && (
            <p className="text-xs text-muted-foreground mt-1">
              Enter your registered email address and we&apos;ll send you a reset link.
            </p>
          )}
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5">
          {error && (
            <div className="rounded-xl bg-destructive/10 p-3 text-xs font-semibold text-destructive">
              {error}
            </div>
          )}
          {notice && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-800">
              {notice}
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
                <Input
                  type="tel"
                  inputMode="tel"
                  pattern={PHONE_HTML_PATTERN}
                  title={PHONE_VALIDATION_MESSAGE}
                  placeholder="+91 98401 12233"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="space-y-1">
            <Label>Email</Label>
            <Input
              required
              type="email"
              pattern={EMAIL_HTML_PATTERN}
              title={EMAIL_VALIDATION_MESSAGE}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {mode !== "forgot" && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label>Password</Label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <Input
                required
                type="password"
                minLength={mode === "register" ? 6 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full h-11 rounded-full font-bold">
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Sign In"
              : mode === "register"
              ? "Register & Continue"
              : "Send Reset Link"}
          </Button>

          {mode === "forgot" && (
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="w-full text-center text-xs font-semibold text-muted-foreground hover:text-primary"
            >
              Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
