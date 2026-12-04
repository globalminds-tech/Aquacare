import { z } from "zod";
import { AttributeInputType, prisma } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

const attrSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1),
  key: z.string().min(1).regex(/^[a-z0-9_]+$/),
  inputType: z.nativeEnum(AttributeInputType).default(AttributeInputType.SELECT),
  options: z.array(z.string()).default([]),
  unit: z.string().optional().nullable(),
  isFilterable: z.boolean().default(true),
  displayOrder: z.coerce.number().int().default(0),
});

const categorySchema = z.object({
  name: z.string().min(2).max(120),
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/),
  parentId: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  displayOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
  attributes: z.array(attrSchema).optional(),
});

export async function GET() {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const categories = await prisma.category.findMany({
    include: {
      parent: { select: { id: true, name: true } },
      attributes: { orderBy: { displayOrder: "asc" } },
      _count: { select: { products: true, children: true } },
    },
    orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
  });
  return Response.json({ categories });
}

export async function POST(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid category" }, { status: 400 });
  }

  const { attributes = [], parentId, ...rest } = parsed.data;
  const category = await prisma.category.create({
    data: {
      ...rest,
      parentId: parentId || null,
      attributes: {
        create: attributes.map((a, idx) => ({
          name: a.name,
          key: a.key,
          inputType: a.inputType,
          options: a.options,
          unit: a.unit ?? null,
          isFilterable: a.isFilterable,
          displayOrder: a.displayOrder ?? idx,
        })),
      },
    },
    include: { attributes: true },
  });

  await logAdminAudit({
    userId: user.id,
    action: "CREATE_CATEGORY",
    entityType: "Category",
    entityId: category.id,
    details: { name: category.name },
  });

  return Response.json({ category }, { status: 201 });
}
