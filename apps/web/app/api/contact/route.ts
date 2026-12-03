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
    .email(EMAIL_VALIDATION_MESSAGE)
    .refine(isValidEmail, EMAIL_VALIDATION_MESSAGE),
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

  const msg = await prisma.contactMessage.create({
    data: {
      name: parsed.data.name.trim(),
      email: parsed.data.email.trim(),
      phone: parsed.data.phone?.trim() || null,
      subject: parsed.data.subject.trim(),
      message: parsed.data.message.trim(),
    },
  });

  return Response.json({ id: msg.id, ok: true }, { status: 201 });
}
