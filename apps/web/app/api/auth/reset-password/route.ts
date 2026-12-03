import { z } from "zod";
import {
  AuthTokenType,
  consumeAuthToken,
  hashPassword,
  prisma,
} from "@aquacare/db";

const resetSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid reset request" },
      { status: 400 }
    );
  }

  const user = await consumeAuthToken(parsed.data.token.trim(), AuthTokenType.PASSWORD_RESET);
  if (!user) {
    return Response.json(
      { error: "This reset link is invalid or has expired. Please request a new one." },
      { status: 400 }
    );
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashPassword(parsed.data.password),
      },
    }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);

  return Response.json({
    ok: true,
    message: "Your password has been updated. Please sign in with your new password.",
  });
}
