import { z } from "zod";
import { prisma } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const singlePriceSchema = z.object({
  mode: z.literal("single"),
  productId: z.string().min(1),
  mrp: z.coerce.number().positive(),
  sellingPrice: z.coerce.number().positive(),
  costPrice: z.coerce.number().nonnegative(),
  reason: z.string().default("Manual price adjustment"),
});

const bulkPriceSchema = z.object({
  mode: z.literal("bulk"),
  scope: z.enum(["ALL", "BRAND", "CATEGORY"]),
  targetId: z.string().optional(),
  adjustmentType: z.enum(["PERCENT", "FLAT"]),
  adjustmentValue: z.coerce.number(),
  reason: z.string().min(2),
});

export async function GET() {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const [products, history] = await Promise.all([
    prisma.product.findMany({
      select: {
        id: true,
        sku: true,
        name: true,
        mrp: true,
        sellingPrice: true,
        costPrice: true,
        taxPercent: true,
        brand: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.priceHistory.findMany({
      include: {
        product: { select: { name: true, sku: true } },
        changedBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
  ]);

  return Response.json({ products, history });
}

export async function POST(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (body?.mode === "single") {
    const parsed = singlePriceSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
    }
    const d = parsed.data;
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUniqueOrThrow({ where: { id: d.productId } });
      await tx.priceHistory.create({
        data: {
          productId: d.productId,
          oldMrp: existing.mrp,
          newMrp: d.mrp,
          oldSellingPrice: existing.sellingPrice,
          newSellingPrice: d.sellingPrice,
          reason: d.reason,
          changedById: user.id,
        },
      });
      return tx.product.update({
        where: { id: d.productId },
        data: { mrp: d.mrp, sellingPrice: d.sellingPrice, costPrice: d.costPrice },
      });
    });

    await logAdminAudit({
      userId: user.id,
      action: "UPDATE_PRICE",
      entityType: "Product",
      entityId: d.productId,
      details: { mrp: d.mrp, sellingPrice: d.sellingPrice },
    });
    return Response.json({ product: updated });
  }

  const parsed = bulkPriceSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid bulk payload" }, { status: 400 });
  }
  const d = parsed.data;
  const targets = await prisma.product.findMany({
    where:
      d.scope === "BRAND" && d.targetId
        ? { brandId: d.targetId }
        : d.scope === "CATEGORY" && d.targetId
        ? { categoryId: d.targetId }
        : {},
  });

  await prisma.$transaction(async (tx) => {
    for (const prod of targets) {
      const oldSelling = Number(prod.sellingPrice);
      const nextSelling =
        d.adjustmentType === "PERCENT"
          ? Math.max(1, Math.round(oldSelling * (1 + d.adjustmentValue / 100)))
          : Math.max(1, Math.round(oldSelling + d.adjustmentValue));
      const nextMrp = Math.max(Number(prod.mrp), nextSelling);

      await tx.priceHistory.create({
        data: {
          productId: prod.id,
          oldMrp: prod.mrp,
          newMrp: nextMrp,
          oldSellingPrice: prod.sellingPrice,
          newSellingPrice: nextSelling,
          reason: d.reason,
          changedById: user.id,
        },
      });
      await tx.product.update({
        where: { id: prod.id },
        data: { sellingPrice: nextSelling, mrp: nextMrp },
      });
    }
  });

  await logAdminAudit({
    userId: user.id,
    action: "BULK_UPDATE_PRICES",
    entityType: "Product",
    details: { count: targets.length, scope: d.scope, value: d.adjustmentValue },
  });

  return Response.json({ updatedCount: targets.length });
}
