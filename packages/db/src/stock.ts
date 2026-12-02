import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  StockMovementType,
} from "./generated/prisma/client";
import type { Prisma } from "./generated/prisma/client";

export interface StockSummary {
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  reorderLevel: number;
  status: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
}

export function summarizeInventory(
  items: Array<{
    currentStock: number;
    reservedStock: number;
    reorderLevel: number;
  }>
): StockSummary {
  const currentStock = items.reduce((sum, i) => sum + i.currentStock, 0);
  const reservedStock = items.reduce((sum, i) => sum + i.reservedStock, 0);
  const availableStock = Math.max(0, currentStock - reservedStock);
  const reorderLevel = items[0]?.reorderLevel ?? 5;

  const status =
    availableStock <= 0
      ? "OUT_OF_STOCK"
      : availableStock <= reorderLevel
      ? "LOW_STOCK"
      : "IN_STOCK";

  return {
    currentStock,
    reservedStock,
    availableStock,
    reorderLevel,
    status,
  };
}

export async function recordStockMovement(
  tx: Prisma.TransactionClient,
  params: {
    inventoryItemId: string;
    type: StockMovementType;
    quantity: number;
    reason?: string;
    referenceId?: string;
    createdById?: string;
  }
) {
  const item = await tx.inventoryItem.findUniqueOrThrow({
    where: { id: params.inventoryItemId },
  });

  const absQty = Math.abs(params.quantity);
  let nextCurrent = item.currentStock;
  let nextReserved = item.reservedStock;
  let nextSold = item.unitsSold;
  let nextReturned = item.unitsReturned;

  switch (params.type) {
    case StockMovementType.INWARD:
      nextCurrent += absQty;
      break;
    case StockMovementType.RESERVE:
      if (item.currentStock - item.reservedStock < absQty) {
        throw new Error("Insufficient available stock to reserve");
      }
      nextReserved += absQty;
      break;
    case StockMovementType.RELEASE:
      nextReserved = Math.max(0, item.reservedStock - absQty);
      break;
    case StockMovementType.SALE:
      if (item.reservedStock >= absQty) {
        nextReserved -= absQty;
      }
      if (item.currentStock < absQty) {
        throw new Error("Insufficient current stock for sale");
      }
      nextCurrent -= absQty;
      nextSold += absQty;
      break;
    case StockMovementType.CANCELLATION:
      nextCurrent += absQty;
      nextSold = Math.max(0, item.unitsSold - absQty);
      break;
    case StockMovementType.RETURN:
      nextCurrent += absQty;
      nextReturned += absQty;
      break;
    case StockMovementType.DAMAGE:
      nextCurrent = Math.max(0, item.currentStock - absQty);
      break;
    case StockMovementType.ADJUSTMENT:
      nextCurrent = Math.max(0, item.currentStock + params.quantity);
      break;
  }

  const updated = await tx.inventoryItem.update({
    where: { id: item.id },
    data: {
      currentStock: nextCurrent,
      reservedStock: nextReserved,
      unitsSold: nextSold,
      unitsReturned: nextReturned,
    },
  });

  await tx.stockMovement.create({
    data: {
      inventoryItemId: item.id,
      type: params.type,
      quantity: params.quantity,
      previousStock: item.currentStock,
      newStock: nextCurrent,
      reason: params.reason ?? null,
      referenceId: params.referenceId ?? null,
      createdById: params.createdById ?? null,
    },
  });

  return updated;
}

/**
 * Atomically releases reserved stock for an unpaid PENDING Razorpay order
 * (e.g. popup dismissed/failed or cancelled by admin) and marks it CANCELLED.
 * Safe against duplicate calls: only transitions PENDING unpaid orders.
 */
export async function releaseOrderReservation(
  tx: Prisma.TransactionClient,
  params: {
    orderId: string;
    reason: string;
    markPaymentFailed?: boolean;
    createdById?: string;
  }
): Promise<boolean> {
  const existing = await tx.order.findUnique({
    where: { id: params.orderId },
    include: { items: true },
  });
  if (!existing) return false;

  const claim = await tx.order.updateMany({
    where: {
      id: existing.id,
      status: OrderStatus.PENDING,
      paymentMethod: PaymentMethod.RAZORPAY,
      paymentStatus: { not: PaymentStatus.PAID },
    },
    data: {
      status: OrderStatus.CANCELLED,
      ...(params.markPaymentFailed ? { paymentStatus: PaymentStatus.FAILED } : {}),
    },
  });
  if (claim.count === 0) return false;

  for (const item of existing.items) {
    const inv = await tx.inventoryItem.findFirst({
      where: item.variantId
        ? { variantId: item.variantId }
        : { productId: item.productId, variantId: null },
    });
    if (inv) {
      await recordStockMovement(tx, {
        inventoryItemId: inv.id,
        type: StockMovementType.RELEASE,
        quantity: item.quantity,
        reason: params.reason,
        referenceId: existing.id,
        createdById: params.createdById,
      });
    }
  }

  if (params.markPaymentFailed) {
    await tx.payment.updateMany({
      where: { orderId: existing.id, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED },
    });
  }

  await tx.orderStatusHistory.create({
    data: {
      orderId: existing.id,
      status: OrderStatus.CANCELLED,
      note: params.reason,
      changedById: params.createdById ?? null,
    },
  });

  return true;
}
