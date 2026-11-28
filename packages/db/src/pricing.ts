import { DiscountType, OfferScope } from "./generated/prisma/client";

export interface ActiveOfferRecord {
  id: string;
  title: string;
  description: string | null;
  scope: OfferScope;
  targetId: string | null;
  discountType: DiscountType;
  discountValue: number | { toNumber(): number };
  startsAt: Date;
  endsAt: Date;
  isFlashSale: boolean;
}

export interface EffectivePricingResult {
  mrp: number;
  baseSellingPrice: number;
  effectivePrice: number;
  discountAmount: number;
  discountPercent: number;
  hasOffer: boolean;
  activeOffer: {
    id: string;
    title: string;
    endsAt: string;
    isFlashSale: boolean;
    discountLabel: string;
  } | null;
}

function toNum(v: number | { toNumber(): number } | string): number {
  if (typeof v === "number") return v;
  if (typeof v === "string") return Number(v);
  return v.toNumber();
}

export function computeEffectivePrice(
  product: {
    id: string;
    brandId: string;
    categoryId: string;
    mrp: number | { toNumber(): number } | string;
    sellingPrice: number | { toNumber(): number } | string;
  },
  activeOffers: ActiveOfferRecord[],
  now = new Date()
): EffectivePricingResult {
  const mrp = Math.round(toNum(product.mrp));
  const baseSellingPrice = Math.round(toNum(product.sellingPrice));

  let bestPrice = baseSellingPrice;
  let bestOffer: ActiveOfferRecord | null = null;

  for (const offer of activeOffers) {
    if (offer.startsAt > now || offer.endsAt < now) continue;

    const matches =
      offer.scope === OfferScope.ALL ||
      (offer.scope === OfferScope.PRODUCT && offer.targetId === product.id) ||
      (offer.scope === OfferScope.BRAND && offer.targetId === product.brandId) ||
      (offer.scope === OfferScope.CATEGORY && offer.targetId === product.categoryId);

    if (!matches) continue;

    const val = toNum(offer.discountValue);
    const candidatePrice =
      offer.discountType === DiscountType.PERCENT
        ? Math.max(0, Math.round(baseSellingPrice * (1 - val / 100)))
        : Math.max(0, Math.round(baseSellingPrice - val));

    if (candidatePrice < bestPrice) {
      bestPrice = candidatePrice;
      bestOffer = offer;
    }
  }

  const effectivePrice = Math.min(mrp, Math.max(0, bestPrice));
  const discountAmount = Math.max(0, mrp - effectivePrice);
  const discountPercent =
    mrp > 0 && discountAmount > 0 ? Math.round((discountAmount / mrp) * 100) : 0;

  return {
    mrp,
    baseSellingPrice,
    effectivePrice,
    discountAmount,
    discountPercent,
    hasOffer: Boolean(bestOffer) || effectivePrice < mrp,
    activeOffer: bestOffer
      ? {
          id: bestOffer.id,
          title: bestOffer.title,
          endsAt: bestOffer.endsAt.toISOString(),
          isFlashSale: bestOffer.isFlashSale,
          discountLabel:
            bestOffer.discountType === DiscountType.PERCENT
              ? `${Math.round(toNum(bestOffer.discountValue))}% OFF`
              : `₹${Math.round(toNum(bestOffer.discountValue))} OFF`,
        }
      : null,
  };
}

export function formatINR(amount: number | string | { toNumber(): number }): string {
  const num = Math.round(toNum(amount));
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatViewCount(views: number): string {
  if (views >= 1_000_000) {
    return `${(views / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (views >= 1_000) {
    return `${(views / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  }
  return String(views);
}
