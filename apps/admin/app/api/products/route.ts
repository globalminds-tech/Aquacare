import { z } from "zod";
import { prisma, ProductStatus, StockMovementType } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/auth";

const productSchema = z.object({
  name: z.string().min(2).max(200),
  slug: z.string().min(2).max(200).regex(/^[a-z0-9-]+$/),
  sku: z.string().min(2).max(50),
  brandId: z.string().min(1),
  categoryId: z.string().min(1),
  description: z.string().min(10),
  shortDescription: z.string().optional().nullable(),
  features: z.array(z.string()).default([]),
  whatsInBox: z.array(z.string()).default([]),
  warrantyText: z.string().optional().nullable(),
  installationInfo: z.string().optional().nullable(),
  mrp: z.coerce.number().nonnegative(),
  sellingPrice: z.coerce.number().nonnegative(),
  taxPercent: z.coerce.number().min(0).max(28).default(18),
  costPrice: z.coerce.number().nonnegative().default(0),
  weightGrams: z.coerce.number().int().optional().nullable(),
  metaTitle: z.string().optional().nullable(),
  metaDescription: z.string().optional().nullable(),
  status: z.nativeEnum(ProductStatus).default(ProductStatus.DRAFT),
  isFeatured: z.boolean().default(false),
  isPopular: z.boolean().default(false),
  viewCount: z.coerce.number().int().min(0).default(0),
  avgRating: z.coerce.number().min(0).max(5).default(0),
  reviewCount: z.coerce.number().int().min(0).default(0),
  initialStock: z.coerce.number().int().min(0).default(10),
  reorderLevel: z.coerce.number().int().min(0).default(5),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        storageKey: z.string().optional().nullable(),
        altText: z.string().default("Water purifier image"),
        sortOrder: z.number().int().default(0),
      })
    )
    .min(1, "At least 1 product image is required")
    .max(5, "Maximum 5 images allowed per product"),
  attributes: z
    .array(
      z.object({
        attributeId: z.string(),
        value: z.string(),
      })
    )
    .default([]),
  variants: z
    .array(
      z.object({
        sku: z.string().min(1),
        name: z.string().min(1),
        color: z.string().optional().nullable(),
        capacity: z.string().optional().nullable(),
        mrp: z.coerce.number().nonnegative(),
        sellingPrice: z.coerce.number().nonnegative(),
      })
    )
    .default([]),
  faqs: z
    .array(
      z.object({
        question: z.string().min(1),
        answer: z.string().min(1),
      })
    )
    .default([]),
});

export async function GET(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const q = url.searchParams.get("q")?.trim() || "";
  const status = url.searchParams.get("status") || "";
  const brandId = url.searchParams.get("brandId") || "";
  const categoryId = url.searchParams.get("categoryId") || "";

  const products = await prisma.product.findMany({
    where: {
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(status ? { status: status as ProductStatus } : {}),
      ...(brandId ? { brandId } : {}),
      ...(categoryId ? { categoryId } : {}),
    },
    include: {
      brand: { select: { id: true, name: true, slug: true } },
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { sortOrder: "asc" } },
      inventoryItems: true,
      attributeValues: true,
      variants: true,
      faqs: { orderBy: { sortOrder: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return Response.json({ products });
}

export async function POST(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = productSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid product payload" },
      { status: 400 }
    );
  }

  const {
    images,
    attributes,
    variants,
    faqs,
    initialStock,
    reorderLevel,
    ...fields
  } = parsed.data;

  try {
    const created = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.create({
        data: {
          ...fields,
          images: {
            create: images.map((img, i) => ({
              url: img.url,
              storageKey: img.storageKey ?? null,
              altText: img.altText || `${fields.name} image ${i + 1}`,
              sortOrder: img.sortOrder ?? i,
            })),
          },
          attributeValues: {
            create: attributes
              .filter((a) => a.value.trim().length > 0)
              .map((a) => ({
                attributeId: a.attributeId,
                value: a.value.trim(),
              })),
          },
          variants: {
            create: variants.map((v) => ({
              sku: v.sku,
              name: v.name,
              color: v.color ?? null,
              capacity: v.capacity ?? null,
              mrp: v.mrp,
              sellingPrice: v.sellingPrice,
            })),
          },
          faqs: {
            create: faqs.map((f, i) => ({
              question: f.question,
              answer: f.answer,
              sortOrder: i,
            })),
          },
        },
      });

      const inv = await tx.inventoryItem.create({
        data: {
          productId: prod.id,
          openingStock: initialStock,
          currentStock: initialStock,
          reservedStock: 0,
          reorderLevel,
        },
      });

      if (initialStock > 0) {
        await tx.stockMovement.create({
          data: {
            inventoryItemId: inv.id,
            type: StockMovementType.INWARD,
            quantity: initialStock,
            previousStock: 0,
            newStock: initialStock,
            reason: "Initial stock on product creation",
            createdById: user.id,
          },
        });
      }

      return prod;
    });

    await logAdminAudit({
      userId: user.id,
      action: "CREATE_PRODUCT",
      entityType: "Product",
      entityId: created.id,
      details: { name: created.name, sku: created.sku },
    });

    return Response.json({ product: created }, { status: 201 });
  } catch (err) {
    const code = (err as { code?: string } | null)?.code;
    if (code === "P2002") {
      return Response.json(
        { error: "A product with this SKU or slug already exists." },
        { status: 409 }
      );
    }
    const message = err instanceof Error ? err.message : "Failed to create product";
    return Response.json({ error: message }, { status: 500 });
  }
}
