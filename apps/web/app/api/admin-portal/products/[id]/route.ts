import { z } from "zod";
import { prisma, ProductStatus } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const updateSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  slug: z.string().min(2).max(200).regex(/^[a-z0-9-]+$/).optional(),
  sku: z.string().min(2).max(50).optional(),
  brandId: z.string().optional(),
  categoryId: z.string().optional(),
  description: z.string().optional(),
  shortDescription: z.string().optional().nullable(),
  features: z.array(z.string()).optional(),
  whatsInBox: z.array(z.string()).optional(),
  warrantyText: z.string().optional().nullable(),
  installationInfo: z.string().optional().nullable(),
  mrp: z.coerce.number().nonnegative().optional(),
  sellingPrice: z.coerce.number().nonnegative().optional(),
  taxPercent: z.coerce.number().min(0).max(28).optional(),
  costPrice: z.coerce.number().nonnegative().optional(),
  weightGrams: z.coerce.number().int().optional().nullable(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  status: z.nativeEnum(ProductStatus).optional(),
  isFeatured: z.boolean().optional(),
  isPopular: z.boolean().optional(),
  viewCount: z.coerce.number().int().min(0).optional(),
  avgRating: z.coerce.number().min(0).max(5).optional(),
  reviewCount: z.coerce.number().int().min(0).optional(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        storageKey: z.string().optional().nullable(),
        altText: z.string().default("Product image"),
        sortOrder: z.number().int().default(0),
      })
    )
    .max(5, "Maximum 5 images allowed per product")
    .optional(),
  attributes: z
    .array(
      z.object({
        attributeId: z.string(),
        value: z.string(),
      })
    )
    .optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().min(1),
        answer: z.string().min(1),
      })
    )
    .optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid payload" },
      { status: 400 }
    );
  }

  const { images, attributes, faqs, ...fields } = parsed.data;

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.product.findUniqueOrThrow({ where: { id } });

    if (
      (fields.mrp !== undefined && Number(existing.mrp) !== fields.mrp) ||
      (fields.sellingPrice !== undefined &&
        Number(existing.sellingPrice) !== fields.sellingPrice)
    ) {
      await tx.priceHistory.create({
        data: {
          productId: id,
          oldMrp: existing.mrp,
          newMrp: fields.mrp ?? existing.mrp,
          oldSellingPrice: existing.sellingPrice,
          newSellingPrice: fields.sellingPrice ?? existing.sellingPrice,
          reason: "Product editor update",
          changedById: user.id,
        },
      });
    }

    if (images) {
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.productImage.createMany({
        data: images.map((img, i) => ({
          productId: id,
          url: img.url,
          storageKey: img.storageKey ?? null,
          altText: img.altText || `${fields.name || existing.name} image ${i + 1}`,
          sortOrder: img.sortOrder ?? i,
        })),
      });
    }

    if (attributes) {
      await tx.productAttributeValue.deleteMany({ where: { productId: id } });
      const validAttrs = attributes.filter((a) => a.value.trim().length > 0);
      if (validAttrs.length > 0) {
        await tx.productAttributeValue.createMany({
          data: validAttrs.map((a) => ({
            productId: id,
            attributeId: a.attributeId,
            value: a.value.trim(),
          })),
        });
      }
    }

    if (faqs) {
      await tx.productFaq.deleteMany({ where: { productId: id } });
      if (faqs.length > 0) {
        await tx.productFaq.createMany({
          data: faqs.map((f, i) => ({
            productId: id,
            question: f.question,
            answer: f.answer,
            sortOrder: i,
          })),
        });
      }
    }

    return tx.product.update({ where: { id }, data: fields });
  });

  await logAdminAudit({
    userId: user.id,
    action: "UPDATE_PRODUCT",
    entityType: "Product",
    entityId: id,
    details: { name: updated.name, sku: updated.sku },
  });

  return Response.json({ product: updated });
}

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  // Duplicate product action
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const src = await prisma.product.findUnique({
    where: { id },
    include: { images: true, attributeValues: true, faqs: true },
  });
  if (!src) return Response.json({ error: "Product not found" }, { status: 404 });

  const suffix = Date.now().toString(36).slice(-4).toUpperCase();
  const copy = await prisma.product.create({
    data: {
      name: `${src.name} (Copy)`,
      slug: `${src.slug}-copy-${suffix.toLowerCase()}`,
      sku: `${src.sku}-${suffix}`,
      brandId: src.brandId,
      categoryId: src.categoryId,
      description: src.description,
      shortDescription: src.shortDescription,
      features: src.features as object,
      whatsInBox: src.whatsInBox as object,
      warrantyText: src.warrantyText,
      installationInfo: src.installationInfo,
      mrp: src.mrp,
      sellingPrice: src.sellingPrice,
      taxPercent: src.taxPercent,
      costPrice: src.costPrice,
      weightGrams: src.weightGrams,
      status: ProductStatus.DRAFT,
      images: {
        create: src.images.map((i) => ({
          url: i.url,
          storageKey: i.storageKey,
          altText: i.altText,
          sortOrder: i.sortOrder,
        })),
      },
      attributeValues: {
        create: src.attributeValues.map((a) => ({
          attributeId: a.attributeId,
          value: a.value,
        })),
      },
      faqs: {
        create: src.faqs.map((f) => ({
          question: f.question,
          answer: f.answer,
          sortOrder: f.sortOrder,
        })),
      },
      inventoryItems: {
        create: { openingStock: 0, currentStock: 0, reservedStock: 0, reorderLevel: 5 },
      },
    },
  });

  await logAdminAudit({
    userId: user.id,
    action: "DUPLICATE_PRODUCT",
    entityType: "Product",
    entityId: copy.id,
    details: { sourceId: id },
  });

  return Response.json({ product: copy }, { status: 201 });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const orderCount = await prisma.orderItem.count({ where: { productId: id } });
  if (orderCount > 0) {
    // Archive instead of hard-deleting products with historical orders
    await prisma.product.update({
      where: { id },
      data: { status: ProductStatus.ARCHIVED },
    });
    return Response.json({ archived: true });
  }

  await prisma.product.delete({ where: { id } });
  await logAdminAudit({
    userId: user.id,
    action: "DELETE_PRODUCT",
    entityType: "Product",
    entityId: id,
  });
  return Response.json({ ok: true });
}
