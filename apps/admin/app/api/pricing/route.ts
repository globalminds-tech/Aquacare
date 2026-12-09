import { z } from "zod";
import { prisma } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/auth";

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
  type: z.enum(["PERCENT", "FLAT"]),
  value: z.coerce.number().refine((v) => v !== 0, "Delta cannot be 0"),
  reason: z.string().trim().min(2).default("Bulk price revision"),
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

  if (body?.mode === "bulk") {
    const parsed = bulkPriceSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message || "Invalid data" }, { status: 400 });
    }
    const d = parsed.data;
    if (d.scope !== "ALL" && !d.targetId) {
      return Response.json({ error: "Please select a brand or category" }, { status: 400 });
    }

    const where =
      d.scope === "BRAND"
        ? { brandId: d.targetId }
        : d.scope === "CATEGORY"
          ? { categoryId: d.targetId }
          : {};

    const targets = await prisma.product.findMany({
      where,
      select: { id: true, mrp: true, sellingPrice: true },
    });

    if (targets.length === 0) {
      return Response.json({ error: "No matching products found for this scope" }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      for (const p of targets) {
        const oldMrp = Number(p.mrp);
        const oldSelling = Number(p.sellingPrice);
        const nextSelling =
          d.type === "PERCENT"
            ? Math.max(1, Math.round(oldSelling * (1 + d.value / 100)))
            : Math.max(1, Math.round((oldSelling + d.value) * 100) / 100);
        const nextMrp = Math.max(oldMrp, nextSelling);

        await tx.priceHistory.create({
          data: {
            productId: p.id,
            oldMrp,
            newMrp: nextMrp,
            oldSellingPrice: oldSelling,
            newSellingPrice: nextSelling,
            reason: d.reason,
            changedById: user.id,
          },
        });

        await tx.product.update({
          where: { id: p.id },
          data: {
            sellingPrice: nextSelling,
            ...(nextMrp !== oldMrp ? { mrp: nextMrp } : {}),
          },
        });
      }
    });

    await logAdminAudit({
      userId: user.id,
      action: "BULK_UPDATE_PRICE",
      entityType: "Product",
      entityId: d.targetId || "ALL",
      details: {
        scope: d.scope,
        type: d.type,
        value: d.value,
        updatedCount: targets.length,
        reason: d.reason,
      },
    });

    return Response.json({ updatedCount: targets.length });
  }

  return Response.json({ error: "Invalid pricing mode" }, { status: 400 });
}
