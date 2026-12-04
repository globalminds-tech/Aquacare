import { z } from "zod";
import { prisma } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const brandSchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/),
  logoUrl: z.string().optional().nullable(),
  bannerUrl: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  displayOrder: z.coerce.number().int().default(0),
  showInTopBrands: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

export async function GET() {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const brands = await prisma.brand.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });
  return Response.json({ brands });
}

export async function POST(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = brandSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid brand data" }, { status: 400 });
  }

  const brand = await prisma.brand.create({ data: parsed.data });
  await logAdminAudit({
    userId: user.id,
    action: "CREATE_BRAND",
    entityType: "Brand",
    entityId: brand.id,
    details: { name: brand.name },
  });
  return Response.json({ brand }, { status: 201 });
}
