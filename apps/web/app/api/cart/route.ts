import { z } from "zod";
import { computeEffectivePrice, prisma, summarizeInventory } from "@aquacare/db";
import { resolveCart } from "@/lib/auth";
import { getActiveOffers } from "@/lib/catalog";

async function buildCartResponse(cartId: string | undefined) {
  if (!cartId) return { items: [], subtotal: 0, mrpTotal: 0, count: 0 };

  const [offers, rows] = await Promise.all([
    getActiveOffers(),
    prisma.cartItem.findMany({
      where: { cartId },
      include: {
        product: {
          include: {
            brand: { select: { name: true, slug: true } },
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
            inventoryItems: true,
          },
        },
        variant: true,
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  let subtotal = 0;
  let mrpTotal = 0;
  let count = 0;

  const items = rows.map((row) => {
    const pricing = computeEffectivePrice(row.product, offers);
    const stock = summarizeInventory(row.product.inventoryItems);
    const unitPrice = row.variant ? Number(row.variant.sellingPrice) : pricing.effectivePrice;
    const mrp = row.variant ? Number(row.variant.mrp) : pricing.mrp;
    const lineTotal = unitPrice * row.quantity;
    subtotal += lineTotal;
    mrpTotal += mrp * row.quantity;
    count += row.quantity;

    return {
      id: row.id,
      productId: row.productId,
      variantId: row.variantId,
      slug: row.product.slug,
      sku: row.variant?.sku || row.product.sku,
      name: row.product.name,
      variantName: row.variant?.name || null,
      brandName: row.product.brand.name,
      imageUrl: row.product.images[0]?.url || "/demo/products/ro-royal.svg",
      mrp,
      unitPrice,
      quantity: row.quantity,
      lineTotal,
      availableStock: stock.availableStock,
    };
  });

  return { items, subtotal, mrpTotal, savings: Math.max(0, mrpTotal - subtotal), count };
}

export async function GET() {
  const { cart } = await resolveCart(false);
  return Response.json(await buildCartResponse(cart?.id));
}

export async function POST(req: Request) {
  const schema = z.object({
    productId: z.string().min(1),
    variantId: z.string().optional().nullable(),
    quantity: z.coerce.number().int().min(1).max(20).default(1),
    mode: z.enum(["add", "set"]).default("add"),
  });

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid cart item" }, { status: 400 });
  }

  const product = await prisma.product.findUnique({
    where: { id: parsed.data.productId },
    include: { inventoryItems: true },
  });
  if (!product) return Response.json({ error: "Product not found" }, { status: 404 });

  const stock = summarizeInventory(product.inventoryItems);
  if (stock.availableStock <= 0) {
    return Response.json({ error: "Product is currently out of stock" }, { status: 409 });
  }

  const { cart } = await resolveCart(true);
  if (!cart) return Response.json({ error: "Could not initialize cart" }, { status: 500 });

  const existing = await prisma.cartItem.findFirst({
    where: {
      cartId: cart.id,
      productId: parsed.data.productId,
      variantId: parsed.data.variantId ?? null,
    },
  });

  const targetQty =
    parsed.data.mode === "set"
      ? parsed.data.quantity
      : (existing?.quantity || 0) + parsed.data.quantity;

  const clampedQty = Math.min(stock.availableStock, Math.max(1, targetQty));

  if (existing) {
    await prisma.cartItem.update({
      where: { id: existing.id },
      data: { quantity: clampedQty },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: parsed.data.productId,
        variantId: parsed.data.variantId ?? null,
        quantity: clampedQty,
      },
    });
  }

  return Response.json(await buildCartResponse(cart.id));
}

export async function DELETE(req: Request) {
  const itemId = new URL(req.url).searchParams.get("itemId");
  const { cart } = await resolveCart(false);
  if (!cart) return Response.json({ items: [], subtotal: 0, mrpTotal: 0, count: 0 });

  if (itemId) {
    await prisma.cartItem.deleteMany({ where: { id: itemId, cartId: cart.id } });
  } else {
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
  }

  return Response.json(await buildCartResponse(cart.id));
}
