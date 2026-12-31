import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_PUBLIC_PATHS = [
  "/login",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/health",
  "/api/media",
];

const STATIC_PASSTHROUGH_PREFIXES = ["/_next", "/demo", "/images", "/logo.png", "/icon.png", "/favicon.ico"];

function getConfiguredAdminHost(): string | null {
  const raw = process.env.NEXT_PUBLIC_ADMIN_URL?.trim();
  if (!raw) return null;
  try {
    const host = new URL(raw).hostname.toLowerCase();
    return host === "localhost" || host === "127.0.0.1" ? null : host;
  } catch {
    return null;
  }
}

function isAdminRequestHost(request: NextRequest): boolean {
  const rawHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
  const hostname = rawHost.split(":")[0]?.toLowerCase() ?? "";
  if (!hostname) return false;
  if (hostname.startsWith("admin.")) return true;
  const configuredHost = getConfiguredAdminHost();
  return Boolean(configuredHost && hostname === configuredHost);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (STATIC_PASSTHROUGH_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }

  // Temporarily pause deployment (remove this block to restore the site)
  return new NextResponse(
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Deployment Paused</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:system-ui,-apple-system,sans-serif;background:#fff;color:#171717;text-align:center;padding:24px}h1{font-size:1.35rem;font-weight:500;margin:0 0 8px}p{font-size:.95rem;color:#525252;margin:0}</style></head><body><main><h1>Monthly server usage &amp; compute hours limit exceeded.</h1><p>Please contact the administration.</p></main></body></html>`,
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );

  const isAdminHost = isAdminRequestHost(request);

  if (!isAdminHost) {
    if (
      pathname === "/admin-portal" ||
      pathname.startsWith("/admin-portal/") ||
      pathname === "/api/admin-portal" ||
      pathname.startsWith("/api/admin-portal/")
    ) {
      return new NextResponse("Not Found", { status: 404 });
    }
    return NextResponse.next();
  }

  const isPublic = ADMIN_PUBLIC_PATHS.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isPublic) {
    const sessionToken = request.cookies.get("aquacare_admin_session")?.value;
    if (!sessionToken) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.search = "";
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (
    pathname === "/admin-portal" ||
    pathname.startsWith("/admin-portal/") ||
    pathname === "/api/admin-portal" ||
    pathname.startsWith("/api/admin-portal/")
  ) {
    return NextResponse.next();
  }

  const rewriteUrl = request.nextUrl.clone();
  if (pathname === "/api" || pathname.startsWith("/api/")) {
    rewriteUrl.pathname = `/api/admin-portal${pathname.slice(4)}`;
  } else if (pathname === "/") {
    rewriteUrl.pathname = "/admin-portal";
  } else {
    rewriteUrl.pathname = `/admin-portal${pathname}`;
  }

  return NextResponse.rewrite(rewriteUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
