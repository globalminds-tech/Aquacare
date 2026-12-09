import { z } from "zod";
import { DiscountType, OfferScope, prisma } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const offerSchema = z.object({
  title: z.string().min(2),
  description: z.string().optional().nullable(),
  scope: z.nativeEnum(OfferScope),
  targetId: z.string().optional().nullable(),
  discountType: z.nativeEnum(DiscountType),
  discountValue: z.coerce.number().positive(),
  startsAt: z.string(),
  endsAt: z.string(),
  isFlashSale: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const couponSchema = z
  .object({
    code: z.string().min(3).max(30).transform((s) => s.toUpperCase().trim()),
    description: z.string().optional().nullable(),
    discountType: z.nativeEnum(DiscountType),
    discountValue: z.coerce.number().positive(),
    minCartValue: z.coerce.number().nonnegative().optional().nullable(),
    maxDiscount: z.coerce.number().nonnegative().optional().nullable(),
    usageLimit: z.coerce.number().int().positive().optional().nullable(),
    perUserLimit: z.coerce.number().int().positive().optional().nullable(),
    startsAt: z.string(),
    endsAt: z.string(),
    isActive: z.boolean().default(true),
  })
  .refine(
    (d) => d.discountType !== DiscountType.PERCENT || d.discountValue <= 100,
    { message: "Percentage discount cannot exceed 100%" }
  )
  .refine(
    (d) => new Date(d.endsAt) > new Date(d.startsAt),
    { message: "Coupon end date must be after start date" }
  );

export async function GET() {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const [offers, coupons] = await Promise.all([
    prisma.offer.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.coupon.findMany({ orderBy: { createdAt: "desc" } }),
  ]);
  return Response.json({ offers, coupons });
}

export async function POST(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (body?.kind === "coupon") {
    const parsed = couponSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message || "Invalid coupon" }, { status: 400 });
    }
    try {
      const coupon = await prisma.coupon.create({
        data: {
          ...parsed.data,
          startsAt: new Date(parsed.data.startsAt),
          endsAt: new Date(parsed.data.endsAt),
        },
      });
      await logAdminAudit({
        userId: user.id,
        action: "CREATE_COUPON",
        entityType: "Coupon",
        entityId: coupon.id,
        details: { code: coupon.code },
      });
      return Response.json({ coupon }, { status: 201 });
    } catch (err) {
      const msg = err instanceof Error && err.message.includes("Unique")
        ? "Coupon code already exists"
        : "Failed to create coupon";
      return Response.json({ error: msg }, { status: 409 });
    }
  }

  const parsed = offerSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid offer" }, { status: 400 });
  }
  const offer = await prisma.offer.create({
    data: {
      ...parsed.data,
      targetId: parsed.data.targetId || null,
      startsAt: new Date(parsed.data.startsAt),
      endsAt: new Date(parsed.data.endsAt),
    },
  });
  await logAdminAudit({
    userId: user.id,
    action: "CREATE_OFFER",
    entityType: "Offer",
    entityId: offer.id,
    details: { title: offer.title },
  });
  return Response.json({ offer }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (body?.kind === "coupon" && body?.id) {
    if (body.code !== undefined) {
      const parsed = couponSchema.safeParse(body);
      if (!parsed.success) {
        return Response.json(
          { error: parsed.error.issues[0]?.message || "Invalid coupon" },
          { status: 400 }
        );
      }
      try {
        const coupon = await prisma.coupon.update({
          where: { id: body.id },
          data: {
            ...parsed.data,
            startsAt: new Date(parsed.data.startsAt),
            endsAt: new Date(parsed.data.endsAt),
          },
        });
        await logAdminAudit({
          userId: user.id,
          action: "UPDATE_COUPON",
          entityType: "Coupon",
          entityId: coupon.id,
          details: { code: coupon.code },
        });
        return Response.json({ coupon });
      } catch (err) {
        const msg = err instanceof Error && err.message.includes("Unique")
          ? "Coupon code already exists"
          : "Failed to update coupon";
        return Response.json({ error: msg }, { status: 409 });
      }
    }
    const coupon = await prisma.coupon.update({
      where: { id: body.id },
      data: { isActive: Boolean(body.isActive) },
    });
    return Response.json({ coupon });
  }
  if (body?.id) {
    if (body.title !== undefined) {
      const parsed = offerSchema.safeParse(body);
      if (!parsed.success) {
        return Response.json(
          { error: parsed.error.issues[0]?.message || "Invalid offer" },
          { status: 400 }
        );
      }
      const offer = await prisma.offer.update({
        where: { id: body.id },
        data: {
          ...parsed.data,
          targetId: parsed.data.targetId || null,
          startsAt: new Date(parsed.data.startsAt),
          endsAt: new Date(parsed.data.endsAt),
        },
      });
      await logAdminAudit({
        userId: user.id,
        action: "UPDATE_OFFER",
        entityType: "Offer",
        entityId: offer.id,
        details: { title: offer.title },
      });
      return Response.json({ offer });
    }
    const offer = await prisma.offer.update({
      where: { id: body.id },
      data: { isActive: Boolean(body.isActive) },
    });
    return Response.json({ offer });
  }
  return Response.json({ error: "Missing id" }, { status: 400 });
}

export async function DELETE(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const kind = url.searchParams.get("kind");
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  if (kind === "coupon") {
    await prisma.coupon.delete({ where: { id } });
  } else {
    await prisma.offer.delete({ where: { id } });
  }
  return Response.json({ ok: true });
}
