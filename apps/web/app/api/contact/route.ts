import { z } from "zod";
import { prisma } from "@aquacare/db";

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().max(20).optional(),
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
