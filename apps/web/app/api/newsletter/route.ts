import { z } from "zod";
import { prisma } from "@aquacare/db";

export async function POST(req: Request) {
  const parsed = z
    .object({ email: z.string().email() })
    .safeParse(await req.json().catch(() => null));

  if (!parsed.success) {
    return Response.json({ error: "Please enter a valid email address" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase().trim();
  await prisma.newsletterSubscriber.upsert({
    where: { email },
    update: { isActive: true },
    create: { email },
  });

  return Response.json({ ok: true, message: "Subscribed to AquaCareShop updates!" });
}
