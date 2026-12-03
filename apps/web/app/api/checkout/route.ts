import { z } from "zod";
import {
  computeEffectivePrice,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  prisma,
  recordStockMovement,
  sendCodOrderConfirmedEmail,
  StockMovementType,
  summarizeInventory,
  validateCouponForCustomer,
} from "@aquacare/db";
import { resolveCart } from "@/lib/auth";
import { getActiveOffers } from "@/lib/catalog";

import {
  EMAIL_VALIDATION_MESSAGE,
  isValidEmail,
  isValidPhone,
  PHONE_VALIDATION_MESSAGE,
} from "@aquacare/ui/lib/validation";

const checkoutSchema = z.object({
  fullName: z.string().min(2),
  email: z
    .string()
    .trim()
    .email(EMAIL_VALIDATION_MESSAGE)
    .refine(isValidEmail, EMAIL_VALIDATION_MESSAGE),
  phone: z
    .string()
    .trim()
    .min(10, PHONE_VALIDATION_MESSAGE)
    .max(20, PHONE_VALIDATION_MESSAGE)
    .refine(isValidPhone, PHONE_VALIDATION_MESSAGE),
  line1: z.string().min(4),
  line2: z.string().optional(),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().min(4).max(10),
  shippingMethod: z.enum(["standard", "express"]).default("standard"),
  paymentMethod: z.nativeEnum(PaymentMethod),
  couponCode: z.string().optional().nullable(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Please complete all address fields" },
      { status: 400 }
    );
  }

  const { cart, user } = await resolveCart(false);
  if (!cart) {
    return Response.json({ error: "Your cart is empty" }, { status: 400 });
  }

  const cartItems = await prisma.cartItem.findMany({
    where: { cartId: cart.id },
    include: {
      product: { include: { inventoryItems: true, images: { take: 1, orderBy: { sortOrder: "asc" } } } },
      variant: true,
    },
  });

  if (cartItems.length === 0) {
    return Response.json({ error: "Your cart is empty" }, { status: 400 });
  }

  const offers = await getActiveOffers();
  const d = parsed.data;

  try {
    const orderResult = await prisma.$transaction(async (tx) => {
    let subtotal = 0;
    let discountTotal = 0;
    let gstTotal = 0;

    const preparedItems: Array<{
      productId: string;
      variantId: string | null;
      sku: string;
      title: string;
      imageUrl: string | null;
      mrp: number;
      unitPrice: number;
      taxPercent: number;
      taxAmount: number;
      quantity: number;
      lineTotal: number;
      inventoryItemId: string;
    }> = [];

    for (const item of cartItems) {
      const stock = summarizeInventory(item.product.inventoryItems);
      if (stock.availableStock < item.quantity) {
        throw new Error(`Insufficient stock for ${item.product.name}`);
      }

      const inv = item.product.inventoryItems[0];
      if (!inv) {
        throw new Error(`Inventory record missing for ${item.product.name}`);
      }

      const pricing = computeEffectivePrice(item.product, offers);
      const unitPrice = item.variant ? Number(item.variant.sellingPrice) : pricing.effectivePrice;
      const mrp = item.variant ? Number(item.variant.mrp) : pricing.mrp;
      const lineTotal = unitPrice * item.quantity;
      const taxPercent = Number(item.product.taxPercent);
      const taxAmount = Math.round((lineTotal * taxPercent) / (100 + taxPercent));

      subtotal += lineTotal;
      discountTotal += Math.max(0, (mrp - unitPrice) * item.quantity);
      gstTotal += taxAmount;

      preparedItems.push({
        productId: item.productId,
        variantId: item.variantId,
        sku: item.variant?.sku || item.product.sku,
        title: item.product.name,
        imageUrl: item.product.images[0]?.url || null,
        mrp,
        unitPrice,
        taxPercent,
        taxAmount,
        quantity: item.quantity,
        lineTotal,
        inventoryItemId: inv.id,
      });
    }

    let couponDiscount = 0;
    let appliedCoupon: string | null = null;
    if (d.couponCode) {
      const couponRes = await validateCouponForCustomer(tx, {
        code: d.couponCode,
        subtotal,
        userId: user?.id,
        email: user?.email || d.email,
      });
      if (!couponRes.valid) {
        throw new Error(couponRes.error);
      }
      if (couponRes.coupon.usageLimit !== null) {
        const claimed = await tx.coupon.updateMany({
          where: {
            id: couponRes.coupon.id,
            usedCount: { lt: couponRes.coupon.usageLimit },
          },
          data: { usedCount: { increment: 1 } },
        });
        if (claimed.count === 0) {
          throw new Error("Coupon usage limit reached");
        }
      } else {
        await tx.coupon.update({
          where: { id: couponRes.coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }
      couponDiscount = couponRes.discount;
      appliedCoupon = couponRes.coupon.code;
    }

    const shippingFee =
      d.shippingMethod === "express" ? 249 : subtotal >= 999 ? 0 : 99;
    const grandTotal = Math.max(0, subtotal - couponDiscount + shippingFee);
    const orderNumber = `AQC-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const isCod = d.paymentMethod === PaymentMethod.COD;
    const customerName = user?.name || d.fullName;
    const customerEmail = user?.email || d.email;

    const order = await tx.order.create({
      data: {
        orderNumber,
        userId: user?.id ?? null,
        guestEmail: customerEmail,
        guestPhone: d.phone,
        shippingAddress: {
          fullName: customerName,
          phone: d.phone,
          line1: d.line1,
          line2: d.line2 || "",
          city: d.city,
          state: d.state,
          pincode: d.pincode,
        },
        shippingMethod:
          d.shippingMethod === "express"
            ? "Express Priority Delivery"
            : "Standard Free Delivery",
        paymentMethod: d.paymentMethod,
        paymentStatus: PaymentStatus.PENDING,
        status: isCod ? OrderStatus.CONFIRMED : OrderStatus.PENDING,
        subtotal,
        discountTotal,
        couponCode: appliedCoupon,
        couponDiscount,
        gstTotal,
        shippingFee,
        grandTotal,
        items: {
          create: preparedItems.map((it) => ({
            productId: it.productId,
            variantId: it.variantId,
            sku: it.sku,
            title: it.title,
            imageUrl: it.imageUrl,
            mrp: it.mrp,
            unitPrice: it.unitPrice,
            taxPercent: it.taxPercent,
            taxAmount: it.taxAmount,
            quantity: it.quantity,
            lineTotal: it.lineTotal,
          })),
        },
        history: {
          create: {
            status: isCod ? OrderStatus.CONFIRMED : OrderStatus.PENDING,
            note: isCod
              ? "COD order confirmed & stock deducted"
              : "Order created; awaiting Razorpay payment",
          },
        },
      },
      include: { items: true },
    });

    // Reserve or immediately deduct stock depending on payment method
    for (const item of preparedItems) {
      await recordStockMovement(tx, {
        inventoryItemId: item.inventoryItemId,
        type: isCod ? StockMovementType.SALE : StockMovementType.RESERVE,
        quantity: item.quantity,
        reason: isCod ? `COD Order ${orderNumber}` : `Reserved for Razorpay Order ${orderNumber}`,
        referenceId: order.id,
        createdById: user?.id,
      });

      if (isCod) {
        await tx.product.update({
          where: { id: item.productId },
          data: { unitsSoldCount: { increment: item.quantity } },
        });
      }
    }

    // Clear cart on COD immediately; for Razorpay clear upon verify or keep reserved
    if (isCod) {
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    }

    // Initialize Payment record (real Razorpay order if env keys exist, else simulated test-mode)
    let razorpayOrderId: string | null = null;
    let simulatedTestMode = false;

    if (!isCod) {
      const keyId = process.env.RAZORPAY_KEY_ID;
      const keySecret = process.env.RAZORPAY_KEY_SECRET;
      if (keyId && keySecret) {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            Authorization: `Basic ${auth}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: Math.round(grandTotal * 100),
            currency: "INR",
            receipt: orderNumber,
          }),
        });
        const rzpData = (await rzpRes.json().catch(() => null)) as {
          id?: string;
          error?: { description?: string };
        } | null;
        if (!rzpRes.ok || !rzpData?.id) {
          throw new Error(
            rzpData?.error?.description || "Unable to create Razorpay payment order"
          );
        }
        razorpayOrderId = rzpData.id;
      } else {
        simulatedTestMode = true;
        razorpayOrderId = `order_test_${order.id.slice(-10)}`;
      }

      await tx.payment.create({
        data: {
          orderId: order.id,
          provider: PaymentMethod.RAZORPAY,
          providerOrderId: razorpayOrderId,
          amount: grandTotal,
          currency: "INR",
          status: PaymentStatus.PENDING,
        },
      });
    } else {
      await tx.payment.create({
        data: {
          orderId: order.id,
          provider: PaymentMethod.COD,
          amount: grandTotal,
          currency: "INR",
          status: PaymentStatus.PENDING,
        },
      });
    }

    return { order, razorpayOrderId, simulatedTestMode };
    });

    if (orderResult.order.paymentMethod === PaymentMethod.COD) {
      await sendCodOrderConfirmedEmail(orderResult.order);
    }

    return Response.json({
      orderId: orderResult.order.id,
      orderNumber: orderResult.order.orderNumber,
      grandTotal: Number(orderResult.order.grandTotal),
      paymentMethod: orderResult.order.paymentMethod,
      razorpayOrderId: orderResult.razorpayOrderId,
      razorpayKeyId:
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || null,
      simulatedTestMode: orderResult.simulatedTestMode,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Checkout failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
