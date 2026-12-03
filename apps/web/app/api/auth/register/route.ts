import { cookies, headers } from "next/headers";
import { z } from "zod";
import {
  createUserSession,
  hashPassword,
  prisma,
  sendLoginSuccessEmail,
  UserRole,
  WEB_COOKIE_NAME,
} from "@aquacare/db";

import {
  EMAIL_VALIDATION_MESSAGE,
  isValidEmail,
  isValidPhone,
  PHONE_VALIDATION_MESSAGE,
} from "@aquacare/ui/lib/validation";

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z
    .string()
    .trim()
    .email(EMAIL_VALIDATION_MESSAGE)
    .refine(isValidEmail, EMAIL_VALIDATION_MESSAGE),
  phone: z
    .string()
    .trim()
    .max(20, PHONE_VALIDATION_MESSAGE)
    .refine((v) => v === "" || isValidPhone(v), PHONE_VALIDATION_MESSAGE)
    .optional(),
  password: z.string().min(6).max(100),
});

export async function POST(req: Request) {
  const hdrs = await headers();
  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid registration details" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase().trim();
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) {
    return Response.json({ error: "An account with this email already exists" }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email,
      phone: parsed.data.phone?.trim() || null,
      passwordHash: hashPassword(parsed.data.password),
      role: UserRole.CUSTOMER,
    },
  });

  const ipAddress = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  const { rawToken, expiresAt } = await createUserSession(user.id, {
    userAgent: hdrs.get("user-agent"),
    ipAddress,
  });

  const cookieStore = await cookies();
  cookieStore.set(WEB_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  await sendLoginSuccessEmail({
    to: user.email,
    name: user.name,
    portal: "Storefront",
    ipAddress,
  });

  return Response.json(
    { user: { id: user.id, name: user.name, email: user.email, role: user.role } },
    { status: 201 }
  );
}
