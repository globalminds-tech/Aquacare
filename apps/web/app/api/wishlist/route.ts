import { z } from "zod";
import { prisma } from "@aquacare/db";
import { getCurrentCustomer } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentCustomer();
  if (!user) return Response.json({ productIds: [] });

  const rows = await prisma.wishlist.findMany({
    where: { userId: user.id },
    select: { productId: true },
  });
  return Response.json({ productIds: rows.map((r) => r.productId) });
}

export async function POST(req: Request) {
  const user = await getCurrentCustomer();
  if (!user) {
    return Response.json({ error: "Please sign in to save items to your wishlist" }, { status: 401 });
  }

  const parsed = z.object({ productId: z.string().min(1) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid productId" }, { status: 400 });

  const existing = await prisma.wishlist.findUnique({
    where: { userId_productId: { userId: user.id, productId: parsed.data.productId } },
  });

  if (existing) {
    await prisma.wishlist.delete({ where: { id: existing.id } });
    return Response.json({ wishlisted: false });
  }

  await prisma.wishlist.create({
    data: { userId: user.id, productId: parsed.data.productId },
  });
  return Response.json({ wishlisted: true });
}
