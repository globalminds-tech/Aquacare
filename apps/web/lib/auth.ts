import crypto from "node:crypto";
import { cookies } from "next/headers";
import {
  getSessionUser,
  GUEST_CART_COOKIE_NAME,
  prisma,
  WEB_COOKIE_NAME,
} from "@aquacare/db";

export async function getCurrentCustomer() {
  const cookieStore = await cookies();
  const token = cookieStore.get(WEB_COOKIE_NAME)?.value;
  return getSessionUser(token);
}

export async function resolveCart(createIfMissing = false) {
  const cookieStore = await cookies();
  const user = await getCurrentCustomer();

  if (user) {
    let cart = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (!cart && createIfMissing) {
      cart = await prisma.cart.create({ data: { userId: user.id } });
    }
    return { cart, user, guestToken: null as string | null };
  }

  let guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value ?? null;
  if (guestToken) {
    const cart = await prisma.cart.findUnique({ where: { guestToken } });
    if (cart) return { cart, user: null, guestToken };
  }

  if (!createIfMissing) {
    return { cart: null, user: null, guestToken };
  }

  guestToken = crypto.randomBytes(24).toString("hex");
  const cart = await prisma.cart.create({
    data: {
      guestToken,
      expiresAt: new Date(Date.now() + 30 * 86400000),
    },
  });

  cookieStore.set(GUEST_CART_COOKIE_NAME, guestToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 86400,
  });

  return { cart, user: null, guestToken };
}
