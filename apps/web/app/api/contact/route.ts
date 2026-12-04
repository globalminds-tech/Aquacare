import { z } from "zod";
import { prisma } from "@aquacare/db";

import {
  EMAIL_VALIDATION_MESSAGE,
  isValidEmail,
  isValidPhone,
  PHONE_VALIDATION_MESSAGE,
} from "@aquacare/ui/lib/validation";

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z
    .string()
    .trim()
    .refine((v) => v === "" || isValidEmail(v), EMAIL_VALIDATION_MESSAGE)
    .optional(),
  phone: z
    .string()
    .trim()
    .max(20, PHONE_VALIDATION_MESSAGE)
    .refine((v) => v === "" || isValidPhone(v), PHONE_VALIDATION_MESSAGE)
    .optional(),
  subject: z.string().min(3).max(150),
  message: z.string().min(10).max(2000),
});

export async function POST(req: Request) {
  const parsed = contactSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Please fill all fields" },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email?.trim() || "";
  const normalizedPhone = parsed.data.phone?.trim() || null;

  if (!normalizedEmail && !normalizedPhone) {
    return Response.json(
      { error: "Please provide a phone number or email address" },
      { status: 400 }
    );
  }

  const msg = await prisma.contactMessage.create({
    data: {
      name: parsed.data.name.trim(),
      email: normalizedEmail,
      phone: normalizedPhone,
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim(),
    },
  });

  return Response.json({ id: msg.id, ok: true }, { status: 201 });
}
