import { z } from "zod";
import { DiscountType, prisma } from "@aquacare/db";

export async function POST(req: Request) {
  const parsed = z
    .object({
      code: z.string().min(2),
      subtotal: z.coerce.number().nonnegative(),
    })
    .safeParse(await req.json().catch(() => null));

  if (!parsed.success) {
    return Response.json({ error: "Invalid coupon request" }, { status: 400 });
  }

  const code = parsed.data.code.toUpperCase().trim();
  const now = new Date();
  const coupon = await prisma.coupon.findUnique({ where: { code } });

  if (!coupon || !coupon.isActive || coupon.startsAt > now || coupon.endsAt < now) {
    return Response.json({ error: "Coupon code is invalid or expired" }, { status: 404 });
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return Response.json({ error: "Coupon usage limit reached" }, { status: 409 });
  }
  if (coupon.minCartValue && parsed.data.subtotal < Number(coupon.minCartValue)) {
    return Response.json(
      { error: `Minimum cart value ₹${Number(coupon.minCartValue)} required` },
      { status: 400 }
    );
  }

  const val = Number(coupon.discountValue);
  let discount =
    coupon.discountType === DiscountType.PERCENT
      ? Math.round((parsed.data.subtotal * val) / 100)
      : Math.round(val);

  if (coupon.maxDiscount) {
    discount = Math.min(discount, Number(coupon.maxDiscount));
  }
  discount = Math.min(discount, parsed.data.subtotal);

  return Response.json({
    valid: true,
    code: coupon.code,
    discount,
    description: coupon.description,
  });
}
