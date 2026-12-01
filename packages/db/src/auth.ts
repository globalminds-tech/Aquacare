import crypto from "node:crypto";
import { UserRole } from "./generated/prisma/client";
import { prisma } from "./prisma";

export const ADMIN_COOKIE_NAME = "aquacare_admin_session";
export const WEB_COOKIE_NAME = "aquacare_session";
export const GUEST_CART_COOKIE_NAME = "aquacare_cart_token";
export const VISITOR_COOKIE_NAME = "aquacare_vid";
export const SESSION_TTL_DAYS = 14;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, "hex");
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createUserSession(
  userId: string,
  meta?: { userAgent?: string | null; ipAddress?: string | null }
) {
  const rawToken = generateSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      userAgent: meta?.userAgent ?? null,
      ipAddress: meta?.ipAddress ?? null,
    },
  });

  return { rawToken, expiresAt };
}

export async function getSessionUser(rawToken: string | undefined | null) {
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
        },
      },
    },
  });

  if (!session || session.expiresAt < new Date() || !session.user.isActive) {
    return null;
  }

  return session.user;
}

export async function revokeSession(rawToken: string | undefined | null) {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  await prisma.session.deleteMany({ where: { tokenHash } });
}

export function isAdminRole(role: UserRole): boolean {
  return role === UserRole.ADMIN;
}

export function hashVisitorIdentity(input: string): string {
  const secret = process.env.SESSION_SECRET || "aquacare-visitor-salt-2026";
  return crypto.createHmac("sha256", secret).update(input).digest("hex").slice(0, 32);
}
