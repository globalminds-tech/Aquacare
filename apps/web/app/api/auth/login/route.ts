import { cookies, headers } from "next/headers";
import { z } from "zod";
import {
  createUserSession,
  GUEST_CART_COOKIE_NAME,
  prisma,
  sendLoginSuccessEmail,
  verifyPassword,
  WEB_COOKIE_NAME,
} from "@aquacare/db";

import {
  EMAIL_VALIDATION_MESSAGE,
  isValidEmail,
} from "@aquacare/ui/lib/validation";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email(EMAIL_VALIDATION_MESSAGE)
    .refine(isValidEmail, EMAIL_VALIDATION_MESSAGE),
  password: z.string().min(4),
});

export async function POST(req: Request) {
  const hdrs = await headers();
  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid email or password" }, { status: 400 });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase().trim() },
  });
  if (!user || !user.isActive || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return Response.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_CART_COOKIE_NAME)?.value;

  // Merge guest cart items into customer's cart on login
  if (guestToken) {
    const guestCart = await prisma.cart.findUnique({
      where: { guestToken },
      include: { items: true },
    });
    if (guestCart && guestCart.items.length > 0) {
      const userCart =
        (await prisma.cart.findUnique({ where: { userId: user.id } })) ??
        (await prisma.cart.create({ data: { userId: user.id } }));

      for (const item of guestCart.items) {
        const existing = await prisma.cartItem.findFirst({
          where: {
            cartId: userCart.id,
            productId: item.productId,
            variantId: item.variantId,
          },
        });
        if (existing) {
          await prisma.cartItem.update({
            where: { id: existing.id },
            data: { quantity: existing.quantity + item.quantity },
          });
        } else {
          await prisma.cartItem.create({
            data: {
              cartId: userCart.id,
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
            },
          });
        }
      }
      await prisma.cart.delete({ where: { id: guestCart.id } });
      cookieStore.delete(GUEST_CART_COOKIE_NAME);
    }
  }

  const ipAddress = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  const { rawToken, expiresAt } = await createUserSession(user.id, {
    userAgent: hdrs.get("user-agent"),
    ipAddress,
  });

  cookieStore.set(WEB_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  await sendLoginSuccessEmail({
    to: user.email,
    name: user.name,
    portal: "Storefront",
    ipAddress,
  });

  return Response.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
}
