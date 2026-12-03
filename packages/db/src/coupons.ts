import { DiscountType, OrderStatus, PaymentStatus } from "./generated/prisma/enums";
import type { Prisma, PrismaClient } from "./generated/prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

export async function validateCouponForCustomer(
  db: DbClient,
  params: {
    code: string;
    subtotal: number;
    userId?: string | null;
    email?: string | null;
  }
) {
  const code = params.code.toUpperCase().trim();
  const now = new Date();
  const coupon = await db.coupon.findUnique({ where: { code } });

  if (!coupon || !coupon.isActive || coupon.startsAt > now || coupon.endsAt < now) {
    return {
      valid: false as const,
      status: 404,
      error: "Coupon code is invalid or expired",
    };
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return {
      valid: false as const,
      status: 409,
      error: "Coupon usage limit reached",
    };
  }

  if (coupon.perUserLimit !== null && (params.userId || params.email)) {
    const identityFilters: Prisma.OrderWhereInput[] = [];
    if (params.userId) identityFilters.push({ userId: params.userId });
    if (params.email) {
      identityFilters.push({
        guestEmail: { equals: params.email.trim(), mode: "insensitive" },
      });
    }

    if (identityFilters.length > 0) {
      const priorUses = await db.order.count({
        where: {
          couponCode: coupon.code,
          status: {
            notIn: [OrderStatus.CANCELLED, OrderStatus.RETURNED, OrderStatus.REFUNDED],
          },
          paymentStatus: { not: PaymentStatus.FAILED },
          OR: identityFilters,
        },
      });
      if (priorUses >= coupon.perUserLimit) {
        return {
          valid: false as const,
          status: 409,
          error: `Per-customer limit (${coupon.perUserLimit}) reached for this coupon`,
        };
      }
    }
  }

  if (coupon.minCartValue && params.subtotal < Number(coupon.minCartValue)) {
    return {
      valid: false as const,
      status: 400,
      error: `Minimum cart value ₹${Number(coupon.minCartValue)} required`,
    };
  }

  const val = Number(coupon.discountValue);
  let discount =
    coupon.discountType === DiscountType.PERCENT
      ? Math.round((params.subtotal * val) / 100)
      : Math.round(val);

  if (coupon.maxDiscount !== null) {
    discount = Math.min(discount, Number(coupon.maxDiscount));
  }
  discount = Math.min(discount, params.subtotal);

  return {
    valid: true as const,
    coupon,
    discount,
  };
}

export async function releaseCouponUsage(db: DbClient, couponCode: string | null | undefined) {
  if (!couponCode) return;
  await db.coupon.updateMany({
    where: {
      code: couponCode,
      usedCount: { gt: 0 },
    },
    data: { usedCount: { decrement: 1 } },
  });
}
