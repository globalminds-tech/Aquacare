import { cookies, headers } from "next/headers";
import { z } from "zod";
import {
  ADMIN_COOKIE_NAME,
  createUserSession,
  isAdminRole,
  prisma,
  sendLoginSuccessEmail,
  verifyPassword,
} from "@aquacare/db";

import {
  EMAIL_VALIDATION_MESSAGE,
  isValidEmail,
} from "@aquacare/ui/lib/validation";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email(EMAIL_VALIDATION_MESSAGE)
    .refine(isValidEmail, EMAIL_VALIDATION_MESSAGE),
  password: z.string().min(4),
});

const attemptMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const rec = attemptMap.get(ip);
  if (!rec || rec.resetAt < now) {
    attemptMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (rec.count >= 15) return false;
  rec.count += 1;
  return true;
}

export async function POST(req: Request) {
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!checkRateLimit(ip)) {
    return Response.json(
      { error: "Too many login attempts. Please wait a minute." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid email or password format" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase().trim() },
  });

  if (
    !user ||
    !user.isActive ||
    !isAdminRole(user.role) ||
    !verifyPassword(parsed.data.password, user.passwordHash)
  ) {
    return Response.json(
      { error: "Invalid credentials or insufficient admin permissions" },
      { status: 401 }
    );
  }

  const { rawToken, expiresAt } = await createUserSession(user.id, {
    userAgent: hdrs.get("user-agent"),
    ipAddress: ip,
  });

  await prisma.auditLog.create({
    data: {
      userId: user.id,
      action: "ADMIN_LOGIN",
      entityType: "User",
      entityId: user.id,
      ipAddress: ip,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  await sendLoginSuccessEmail({
    to: user.email,
    name: user.name,
    portal: "Admin Portal",
    role: user.role,
    ipAddress: ip,
  });

  return Response.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}
