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

const patchSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  slug: z.string().min(2).max(120).regex(/^[a-z0-9-]+$/).optional(),
  parentId: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  displayOrder: z.coerce.number().int().optional(),
  isActive: z.boolean().optional(),
  attributes: z.array(attrSchema).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid category" }, { status: 400 });
  }

  const { attributes, parentId, ...rest } = parsed.data;
  if (parentId && parentId === id) {
    return Response.json({ error: "A category cannot be its own parent" }, { status: 400 });
  }

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const cat = await tx.category.update({
        where: { id },
        data: {
          ...rest,
          ...(parentId !== undefined ? { parentId: parentId || null } : {}),
        },
      });

      if (attributes) {
        const keptIds = attributes
          .map((a) => a.id)
          .filter((v): v is string => Boolean(v));

        await tx.categoryAttribute.deleteMany({
          where: {
            categoryId: id,
            ...(keptIds.length > 0 ? { id: { notIn: keptIds } } : {}),
          },
        });

        for (let i = 0; i < attributes.length; i++) {
          const a = attributes[i]!;
          if (a.id) {
            await tx.categoryAttribute.update({
              where: { id: a.id, categoryId: id },
              data: {
                name: a.name,
                key: a.key,
                inputType: a.inputType,
                options: a.options,
                unit: a.unit ?? null,
                isFilterable: a.isFilterable,
                displayOrder: a.displayOrder ?? i,
              },
            });
          } else {
            await tx.categoryAttribute.upsert({
              where: { categoryId_key: { categoryId: id, key: a.key } },
              update: {
                name: a.name,
                inputType: a.inputType,
                options: a.options,
                unit: a.unit ?? null,
                isFilterable: a.isFilterable,
                displayOrder: a.displayOrder ?? i,
              },
              create: {
                categoryId: id,
                name: a.name,
                key: a.key,
                inputType: a.inputType,
                options: a.options,
                unit: a.unit ?? null,
                isFilterable: a.isFilterable,
                displayOrder: a.displayOrder ?? i,
              },
            });
          }
        }
      }

      return cat;
    });

    await logAdminAudit({
      userId: user.id,
      action: "UPDATE_CATEGORY",
      entityType: "Category",
      entityId: id,
      details: { name: updated.name },
    });

    return Response.json({ category: updated });
  } catch (err: unknown) {
    const code = (err as { code?: string })?.code;
    if (code === "P2002") {
      return Response.json(
        { error: "A category with this slug or specification key already exists." },
        { status: 409 }
      );
    }
    if (code === "P2025") {
      return Response.json({ error: "Category or specification not found." }, { status: 404 });
    }
    const message = err instanceof Error ? err.message : "Failed to update category";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const count = await prisma.product.count({ where: { categoryId: id } });
  if (count > 0) {
    return Response.json(
      { error: `Cannot delete category with ${count} products.` },
      { status: 409 }
    );
  }

  await prisma.category.delete({ where: { id } });
  await logAdminAudit({
    userId: user.id,
    action: "DELETE_CATEGORY",
    entityType: "Category",
    entityId: id,
  });
  return Response.json({ ok: true });
}
