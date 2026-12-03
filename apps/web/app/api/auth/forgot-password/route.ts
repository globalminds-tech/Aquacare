import { headers } from "next/headers";
import { z } from "zod";
import {
  AuthTokenType,
  createAuthToken,
  prisma,
  sendPasswordResetEmail,
  UserRole,
} from "@aquacare/db";

import {
  EMAIL_VALIDATION_MESSAGE,
  isValidEmail,
} from "@aquacare/ui/lib/validation";

const forgotSchema = z.object({
  email: z
    .string()
    .trim()
    .email(EMAIL_VALIDATION_MESSAGE)
    .refine(isValidEmail, EMAIL_VALIDATION_MESSAGE),
});

export async function POST(req: Request) {
  const hdrs = await headers();
  const body = await req.json().catch(() => null);
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Please enter a valid email address" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email } });

  if (user && user.isActive && user.role === UserRole.CUSTOMER) {
    const origin =
      hdrs.get("origin") ||
      `${hdrs.get("x-forwarded-proto") || "http"}://${hdrs.get("x-forwarded-host") || hdrs.get("host") || "localhost:3000"}`;
    const { rawToken } = await createAuthToken(user.id, AuthTokenType.PASSWORD_RESET, 30);
    const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(rawToken)}`;

    await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });
  }

  return Response.json({
    ok: true,
    message: "If an account exists for that email, we've sent a password reset link.",
  });
}
