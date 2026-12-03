import { z } from "zod";
import { prisma } from "@aquacare/db";
import { getCurrentCustomer } from "@/lib/auth";

import {
  isValidPhone,
  PHONE_VALIDATION_MESSAGE,
} from "@aquacare/ui/lib/validation";

export const addressSchema = z.object({
  label: z.string().min(1).max(30).default("Home"),
  fullName: z.string().min(2, "Full name is required").max(100),
  phone: z
    .string()
    .trim()
    .min(10, PHONE_VALIDATION_MESSAGE)
    .max(20, PHONE_VALIDATION_MESSAGE)
    .refine(isValidPhone, PHONE_VALIDATION_MESSAGE),
  line1: z.string().min(4, "Address line 1 is required").max(200),
  line2: z.string().max(200).optional().nullable(),
  city: z.string().min(2, "City is required").max(80),
  state: z.string().min(2, "State is required").max(80),
  pincode: z.string().min(4, "Valid pincode is required").max(10),
  isDefault: z.boolean().optional(),
});

export async function GET() {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const addresses = await prisma.address.findMany({
    where: { userId: customer.id },
    orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }],
  });

  return Response.json({ addresses });
}

export async function POST(req: Request) {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid address" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const created = await prisma.$transaction(async (tx) => {
    const existingCount = await tx.address.count({ where: { userId: customer.id } });
    const shouldBeDefault = Boolean(d.isDefault) || existingCount === 0;

    if (shouldBeDefault) {
      await tx.address.updateMany({
        where: { userId: customer.id, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.address.create({
      data: {
        userId: customer.id,
        label: d.label.trim(),
        fullName: d.fullName.trim(),
        phone: d.phone.trim(),
        line1: d.line1.trim(),
        line2: d.line2?.trim() || null,
        city: d.city.trim(),
        state: d.state.trim(),
        pincode: d.pincode.trim(),
        isDefault: shouldBeDefault,
      },
    });
  });

  return Response.json({ address: created }, { status: 201 });
}
