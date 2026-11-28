import { prisma, ProductStatus } from "@aquacare/db";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return Response.json({ products: [], brands: [], categories: [] });
  }

  const [products, brands, categories] = await Promise.all([
    prisma.product.findMany({
      where: {
        status: ProductStatus.PUBLISHED,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { sku: { contains: q, mode: "insensitive" } },
          { brand: { name: { contains: q, mode: "insensitive" } } },
        ],
      },
      select: {
        id: true,
        name: true,
        slug: true,
        sellingPrice: true,
        brand: { select: { name: true } },
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
      },
      take: 6,
    }),
    prisma.brand.findMany({
      where: { isActive: true, name: { contains: q, mode: "insensitive" } },
      select: { name: true, slug: true },
      take: 3,
    }),
    prisma.category.findMany({
      where: { isActive: true, name: { contains: q, mode: "insensitive" } },
      select: { name: true, slug: true },
      take: 3,
    }),
  ]);

  return Response.json({
    products: products.map((p) => ({
      ...p,
      sellingPrice: Number(p.sellingPrice),
      imageUrl: p.images[0]?.url || "/demo/products/ro-royal.svg",
    })),
    brands,
    categories,
  });
}
