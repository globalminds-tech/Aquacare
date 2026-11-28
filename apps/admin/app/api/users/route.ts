import { z } from "zod";
import { hashPassword, isAdminRole, prisma, UserRole } from "@aquacare/db";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/auth";

const createAdminSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(6),
});

export async function POST(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user || !isAdminRole(user.role)) {
    return Response.json({ error: "Admin role required" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = createAdminSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Invalid user" },
      { status: 400 }
    );
  }

  const created = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase().trim(),
      phone: parsed.data.phone ?? null,
      passwordHash: hashPassword(parsed.data.password),
      role: UserRole.ADMIN,
      emailVerifiedAt: new Date(),
    },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  await logAdminAudit({
    userId: user.id,
    action: "CREATE_ADMIN_USER",
    entityType: "User",
    entityId: created.id,
    details: { email: created.email, role: created.role },
  });

  return Response.json({ user: created }, { status: 201 });
}

export async function PATCH(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user || !isAdminRole(user.role)) {
    return Response.json({ error: "Admin role required" }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  if (!body?.id) return Response.json({ error: "Missing user id" }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id: body.id },
    data: {
      ...(typeof body.isActive === "boolean" ? { isActive: body.isActive } : {}),
    },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  await logAdminAudit({
    userId: user.id,
    action: "UPDATE_ADMIN_ACCESS",
    entityType: "User",
    entityId: updated.id,
    details: { isActive: updated.isActive },
  });

  return Response.json({ user: updated });
}
