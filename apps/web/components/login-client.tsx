"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Droplets,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Input } from "@aquacare/ui/components/ui/input";
import { Label } from "@aquacare/ui/components/ui/label";
import {
  EMAIL_HTML_PATTERN,
  EMAIL_VALIDATION_MESSAGE,
  isValidEmail,
  normalizeEmail,
} from "@aquacare/ui/lib/validation";

export function LoginClient() {
  const router = useRouter();
  const [mode, setMode] = React.useState<"login" | "register" | "forgot">("login");
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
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

    if (mode === "register" && trimmedPhone && !/^[0-9]{10}$/.test(trimmedPhone)) {
      setError("Enter a valid 10-digit mobile number");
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
    <div className="w-full max-w-5xl rounded-3xl overflow-hidden bg-white shadow-2xl border border-slate-200/80 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Showcase Panel */}
      <div className="lg:col-span-5 bg-gradient-to-br from-[#061224] via-[#081b36] to-[#040c18] text-white p-8 sm:p-10 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center rounded-xl bg-white px-3 py-1.5 shadow-sm shrink-0"
            >
              <img
                src="/logo.png"
                alt="AquaCareShop.com"
                className="h-9 w-auto object-contain"
              />
            </Link>
            <span className="inline-flex rounded-full bg-cyan-500/15 border border-cyan-400/30 px-3 py-1 text-[10px] font-bold tracking-wider uppercase text-cyan-300">
              {mode === "login"
                ? "Welcome Back"
                : mode === "register"
                  ? "Join AquaCare"
                  : "Recovery"}
            </span>
          </div>

          <div className="space-y-2.5 pt-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
              Pure Water.
              <br />
              Trusted Care.
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Authorized RO, UV &amp; Alkaline purifiers, genuine spares, and doorstep service.
            </p>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 flex items-center gap-3">
              <div className="size-8 rounded-lg bg-cyan-500/15 border border-cyan-400/20 flex items-center justify-center shrink-0">
                <Droplets className="size-4 text-cyan-300" />
              </div>
              <p className="text-xs font-semibold text-white">Certified Water Purifiers &amp; Spares</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 flex items-center gap-3">
              <div className="size-8 rounded-lg bg-cyan-500/15 border border-cyan-400/20 flex items-center justify-center shrink-0">
                <ShieldCheck className="size-4 text-cyan-300" />
              </div>
              <p className="text-xs font-semibold text-white">100% Genuine Spares &amp; Filters</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-2">
          <ShieldCheck className="size-4 text-cyan-400 shrink-0" />
          <span>Official AquaCare Hi-Tech System Store</span>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-4 mb-8">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-primary transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              Back to Home
            </Link>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              {mode === "login"
                ? "Welcome Back 👋"
                : mode === "register"
                  ? "Create AquaCare Account"
                  : "Reset Password"}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5">
              {mode === "login"
                ? "Enter your account credentials to access your portal"
                : mode === "register"
                  ? "Fill in your details to start shopping with AquaCare"
                  : "Enter your registered email address and we'll send you a reset link."}
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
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
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">
                    Full Name <span className="text-sky-500">*</span>
                  </Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      required
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 focus:bg-white"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-700">Mobile Number</Label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      minLength={10}
                      pattern="[0-9]{10}"
                      title="Enter a valid 10-digit mobile number"
                      placeholder="9840112233"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 focus:bg-white"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700">
                Email ID <span className="text-sky-500">*</span>
              </Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  required
                  type="email"
                  pattern={EMAIL_HTML_PATTERN}
                  title={EMAIL_VALIDATION_MESSAGE}
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 focus:bg-white"
                />
              </div>
            </div>

            {mode !== "forgot" && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700">
                  Password <span className="text-sky-500">*</span>
                </Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    required
                    type={showPassword ? "text" : "password"}
                    minLength={mode === "register" ? 6 : undefined}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 rounded-xl border-slate-200 bg-slate-50/70 pl-10 pr-10 focus:bg-white"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {mode === "login" && (
                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-xs font-semibold text-sky-600 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}
              </div>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#07297c] to-[#0284c7] text-white font-bold tracking-wide shadow-md hover:opacity-95 gap-2"
            >
              {loading ? (
                "Please wait..."
              ) : mode === "login" ? (
                <>
                  SIGN IN <ArrowRight className="size-4" />
                </>
              ) : mode === "register" ? (
                <>
                  CREATE ACCOUNT <ArrowRight className="size-4" />
                </>
              ) : (
                <>
                  SEND RESET LINK <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </form>
        </div>

        <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
          {mode === "login" ? (
            <>
              <span className="text-slate-500">New to AquaCareShop?</span>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="inline-flex items-center gap-1 font-bold text-sky-600 hover:underline"
              >
                Create Account <ArrowRight className="size-3.5" />
              </button>
            </>
          ) : mode === "register" ? (
            <>
              <span className="text-slate-500">Already have an account?</span>
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="inline-flex items-center gap-1 font-bold text-sky-600 hover:underline"
              >
                Sign In <ArrowRight className="size-3.5" />
              </button>
            </>
          ) : (
            <>
              <span className="text-slate-500">Remembered your password?</span>
              <button
                type="button"
                onClick={() => switchMode("login")}
                className="inline-flex items-center gap-1 font-bold text-sky-600 hover:underline"
              >
                Back to Sign In <ArrowRight className="size-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
