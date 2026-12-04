import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  getSessionUser,
  isAdminRole,
  prisma,
  UserRole,
} from "@aquacare/db";

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
};

export async function getAdminUser(): Promise<AdminUser | null> {
  await connection();
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const user = await getSessionUser(token);
  if (!user || !isAdminRole(user.role)) {
    return null;
  }
  return user;
}

export async function requireStaffOrAdmin(): Promise<AdminUser> {
  const user = await getAdminUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireAdminOnly(): Promise<AdminUser> {
  return requireStaffOrAdmin();
}

export async function requireApiStaffOrAdmin(): Promise<AdminUser | null> {
  return getAdminUser();
}

export async function logAdminAudit(params: {
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
}) {
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
  await prisma.auditLog.create({
    data: {
      userId: params.userId ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      details: (params.details ?? {}) as object,
      ipAddress: ip,
    },
  });
}
