import { z } from "zod";
import { prisma } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const updateSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/).optional(),
  logoUrl: z.string().optional().nullable(),
  bannerUrl: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  displayOrder: z.coerce.number().int().optional(),
  showInTopBrands: z.boolean().optional(),
  isActive: z.boolean().optional(),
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
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
  }

  const brand = await prisma.brand.update({ where: { id }, data: parsed.data });
  await logAdminAudit({
    userId: user.id,
    action: "UPDATE_BRAND",
    entityType: "Brand",
    entityId: id,
    details: parsed.data,
  });
  return Response.json({ brand });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const productCount = await prisma.product.count({ where: { brandId: id } });
  if (productCount > 0) {
    return Response.json(
      { error: `Cannot delete brand with ${productCount} linked products. Reassign or archive products first.` },
      { status: 409 }
    );
  }

  await prisma.brand.delete({ where: { id } });
  await logAdminAudit({
    userId: user.id,
    action: "DELETE_BRAND",
    entityType: "Brand",
    entityId: id,
  });
  return Response.json({ ok: true });
}
