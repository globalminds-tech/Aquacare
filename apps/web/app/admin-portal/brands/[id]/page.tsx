import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { formatINR, formatViewCount, prisma } from "@aquacare/db";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { AdminDetailSkeleton, AdminPageShell } from "@/components/admin/admin-page-shell";
import { requireStaffOrAdmin } from "@/lib/admin-auth";

async function BrandDetailContent({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffOrAdmin();
  const { id } = await params;

  const brand = await prisma.brand.findUnique({
    where: { id },
    include: {
      products: {
        orderBy: { name: "asc" },
        include: {
          category: { select: { name: true } },
          images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
          inventoryItems: { select: { currentStock: true, reservedStock: true, reorderLevel: true } },
        },
      },
    },
  });

  if (!brand) notFound();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Link
            href="/brands"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            Back to Brands
          </Link>
          <div className="flex items-center gap-3">
            {brand.logoUrl && (
              <div className="h-12 w-20 rounded-xl overflow-hidden bg-white border border-border shrink-0 flex items-center justify-center">
                <img
                  src={brand.logoUrl}
                  alt={brand.name}
                  className="h-full w-full object-cover object-center"
                />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">{brand.name}</h1>
                <Badge variant={brand.isActive ? "success" : "destructive"}>
                  {brand.isActive ? "Active" : "Inactive"}
                </Badge>
                {brand.showInTopBrands && <Badge variant="aqua">Top Brand</Badge>}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                /{brand.slug} · {brand.products.length} product{brand.products.length === 1 ? "" : "s"}
              </p>
            </div>
          </div>
          {brand.description && (
            <p className="text-sm text-muted-foreground max-w-2xl">{brand.description}</p>
          )}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Products under {brand.name} ({brand.products.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {brand.products.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No products are currently assigned to {brand.name}.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase text-muted-foreground">
                  <th className="py-3 px-2">Product</th>
                  <th className="py-3 px-2">Category</th>
                  <th className="py-3 px-2">Price / MRP</th>
                  <th className="py-3 px-2">Stock</th>
                  <th className="py-3 px-2">Views</th>
                  <th className="py-3 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {brand.products.map((p) => {
                  const avail = p.inventoryItems.reduce(
                    (s, i) => s + (i.currentStock - i.reservedStock),
                    0
                  );
                  const reorderLevel = p.inventoryItems[0]?.reorderLevel ?? 5;
                  return (
                    <tr key={p.id} className="hover:bg-secondary/30">
                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={p.images[0]?.url || "/demo/products/ro-royal.svg"}
                            alt={p.name}
                            className="size-10 rounded-lg border border-border bg-white object-contain p-0.5 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold truncate max-w-xs">{p.name}</p>
                            <p className="text-xs font-mono text-muted-foreground">{p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 text-xs">{p.category.name}</td>
                      <td className="py-2.5 px-2">
                        <p className="font-bold">{formatINR(p.sellingPrice)}</p>
                        <p className="text-xs line-through text-muted-foreground">
                          {formatINR(p.mrp)}
                        </p>
                      </td>
                      <td className="py-2.5 px-2">
                        <Badge
                          variant={
                            avail <= 0
                              ? "destructive"
                              : avail <= reorderLevel
                              ? "warning"
                              : "success"
                          }
                        >
                          {avail}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-primary font-semibold">
                          <Eye className="size-3.5" />
                          {formatViewCount(p.viewCount)}
                        </span>
                      </td>
                      <td className="py-2.5 px-2">
                        <Badge variant={p.status === "PUBLISHED" ? "aqua" : "outline"}>
                          {p.status}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function BrandDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AdminPageShell skeleton={<AdminDetailSkeleton />}>
      <BrandDetailContent params={params} />
    </AdminPageShell>
  );
}
