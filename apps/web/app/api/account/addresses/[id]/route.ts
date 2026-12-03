import { prisma } from "@aquacare/db";
import { getCurrentCustomer } from "@/lib/auth";
import { addressSchema } from "../route";

const patchAddressSchema = addressSchema.partial();

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.address.findFirst({
    where: { id, userId: customer.id },
  });
  if (!existing) {
    return Response.json({ error: "Address not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = patchAddressSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid address update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await prisma.$transaction(async (tx) => {
    if (d.isDefault) {
      await tx.address.updateMany({
        where: { userId: customer.id, isDefault: true, id: { not: id } },
        data: { isDefault: false },
      });
    }

    return tx.address.update({
      where: { id },
      data: {
        ...(d.label !== undefined ? { label: d.label.trim() } : {}),
        ...(d.fullName !== undefined ? { fullName: d.fullName.trim() } : {}),
        ...(d.phone !== undefined ? { phone: d.phone.trim() } : {}),
        ...(d.line1 !== undefined ? { line1: d.line1.trim() } : {}),
        ...(d.line2 !== undefined ? { line2: d.line2?.trim() || null } : {}),
        ...(d.city !== undefined ? { city: d.city.trim() } : {}),
        ...(d.state !== undefined ? { state: d.state.trim() } : {}),
        ...(d.pincode !== undefined ? { pincode: d.pincode.trim() } : {}),
        ...(d.isDefault !== undefined ? { isDefault: d.isDefault } : {}),
      },
    });
  });

  return Response.json({ address: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.address.findFirst({
    where: { id, userId: customer.id },
  });
  if (!existing) {
    return Response.json({ error: "Address not found" }, { status: 404 });
  }

  await prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id } });

    if (existing.isDefault) {
      const next = await tx.address.findFirst({
        where: { userId: customer.id },
        orderBy: { updatedAt: "desc" },
      });
      if (next) {
        await tx.address.update({
          where: { id: next.id },
          data: { isDefault: true },
        });
      }
    }
  });

  return Response.json({ ok: true });
}
