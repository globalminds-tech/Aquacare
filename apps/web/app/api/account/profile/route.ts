import { z } from "zod";
import { hashPassword, prisma, verifyPassword } from "@aquacare/db";
import { getCurrentCustomer } from "@/lib/auth";

import {
  isValidPhone,
  PHONE_VALIDATION_MESSAGE,
} from "@aquacare/ui/lib/validation";

const profileSchema = z.object({
  action: z.enum(["profile", "password"]),
  name: z.string().min(2, "Name must be at least 2 characters").max(100).optional(),
  phone: z
    .string()
    .trim()
    .max(20, PHONE_VALIDATION_MESSAGE)
    .refine((v) => v === "" || isValidPhone(v), PHONE_VALIDATION_MESSAGE)
    .optional()
    .nullable(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6, "New password must be at least 6 characters").max(100).optional(),
});

export async function PATCH(req: Request) {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid input" },
      { status: 400 }
    );
  }

  if (parsed.data.action === "profile") {
    if (!parsed.data.name) {
      return Response.json({ error: "Name is required" }, { status: 400 });
    }
    const updated = await prisma.user.update({
      where: { id: customer.id },
      data: {
        name: parsed.data.name.trim(),
        phone: parsed.data.phone?.trim() || null,
      },
      select: { id: true, name: true, email: true, phone: true },
    });
    return Response.json({ ok: true, user: updated });
  }

  if (!parsed.data.currentPassword || !parsed.data.newPassword) {
    return Response.json(
      { error: "Current password and new password are required" },
      { status: 400 }
    );
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: customer.id },
    select: { id: true, passwordHash: true },
  });
  if (!dbUser || !verifyPassword(parsed.data.currentPassword, dbUser.passwordHash)) {
    return Response.json({ error: "Current password is incorrect" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: customer.id },
    data: { passwordHash: hashPassword(parsed.data.newPassword) },
  });

  return Response.json({ ok: true, message: "Password updated successfully" });
}
