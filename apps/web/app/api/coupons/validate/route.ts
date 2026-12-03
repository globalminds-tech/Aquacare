import { z } from "zod";
import { prisma, validateCouponForCustomer } from "@aquacare/db";
import { getCurrentCustomer } from "@/lib/auth";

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

  const customer = await getCurrentCustomer();
  const res = await validateCouponForCustomer(prisma, {
    code: parsed.data.code,
    subtotal: parsed.data.subtotal,
    userId: customer?.id,
    email: customer?.email,
  });

  if (!res.valid) {
    return Response.json({ error: res.error }, { status: res.status });
  }

  return Response.json({
    valid: true,
    code: res.coupon.code,
    discount: res.discount,
    description: res.coupon.description,
  });
}
