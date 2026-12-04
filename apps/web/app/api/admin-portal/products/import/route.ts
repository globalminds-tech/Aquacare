import { z } from "zod";
import { prisma, ProductStatus, StockMovementType } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const rowSchema = z.object({
  sku: z.string().min(2),
  name: z.string().min(2),
  slug: z.string().min(2),
  brandSlug: z.string().min(1),
  categorySlug: z.string().min(1),
  mrp: z.coerce.number().positive(),
  sellingPrice: z.coerce.number().positive(),
  costPrice: z.coerce.number().nonnegative().default(0),
  stock: z.coerce.number().int().nonnegative().default(10),
  description: z.string().default("Genuine water purifier product from AquaCareShop.com."),
  imageUrl: z.string().default("/demo/products/ro-royal.svg"),
  status: z.nativeEnum(ProductStatus).default(ProductStatus.PUBLISHED),
});

export async function POST(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const rows = Array.isArray(body?.rows) ? body.rows : [];
  if (rows.length === 0) {
    return Response.json({ error: "No CSV rows supplied" }, { status: 400 });
  }

  const brands = await prisma.brand.findMany();
  const categories = await prisma.category.findMany();
  const brandBySlug = new Map(brands.map((b) => [b.slug, b.id]));
  const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));

  let imported = 0;
  const errors: string[] = [];

  for (let i = 0; i < rows.length; i++) {
    const parsed = rowSchema.safeParse(rows[i]);
    if (!parsed.success) {
      errors.push(`Row ${i + 1}: ${parsed.error.issues[0]?.message}`);
      continue;
    }
    const r = parsed.data;
    const brandId = brandBySlug.get(r.brandSlug);
    const categoryId = catBySlug.get(r.categorySlug);
    if (!brandId || !categoryId) {
      errors.push(`Row ${i + 1}: Unknown brandSlug (${r.brandSlug}) or categorySlug (${r.categorySlug})`);
      continue;
    }

    try {
      const prod = await prisma.product.create({
        data: {
          sku: r.sku,
          name: r.name,
          slug: r.slug,
          brandId,
          categoryId,
          mrp: r.mrp,
          sellingPrice: r.sellingPrice,
          costPrice: r.costPrice,
          description: r.description,
          status: r.status,
          images: { create: [{ url: r.imageUrl, altText: r.name, sortOrder: 0 }] },
          inventoryItems: {
            create: {
              openingStock: r.stock,
              currentStock: r.stock,
              movements: {
                create: {
                  type: StockMovementType.INWARD,
                  quantity: r.stock,
                  previousStock: 0,
                  newStock: r.stock,
                  reason: "CSV Bulk Import",
                  createdById: user.id,
                },
              },
            },
          },
        },
      });
      if (prod) imported += 1;
    } catch (e) {
      errors.push(`Row ${i + 1} (${r.sku}): ${e instanceof Error ? e.message : "Failed"}`);
    }
  }

  await logAdminAudit({
    userId: user.id,
    action: "BULK_IMPORT_PRODUCTS",
    entityType: "Product",
    details: { imported, errorCount: errors.length },
  });

  return Response.json({ imported, errors });
}
