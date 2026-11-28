import { z } from "zod";
import { OrderStatus, prisma, ReviewStatus } from "@aquacare/db";
import { getCurrentCustomer } from "@/lib/auth";

const reviewSchema = z.object({
  productId: z.string().min(1),
  authorName: z.string().min(2).max(80),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().max(120).optional(),
  comment: z.string().min(8).max(1500),
});

export async function POST(req: Request) {
  const parsed = reviewSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message || "Please fill all review fields" },
      { status: 400 }
    );
  }

  const user = await getCurrentCustomer();
  let isVerifiedPurchase = false;
  if (user) {
    const delivered = await prisma.orderItem.findFirst({
      where: {
        productId: parsed.data.productId,
        order: { userId: user.id, status: OrderStatus.DELIVERED },
      },
    });
    isVerifiedPurchase = Boolean(delivered);
  }

  const review = await prisma.review.create({
    data: {
      productId: parsed.data.productId,
      userId: user?.id ?? null,
      authorName: parsed.data.authorName.trim(),
      rating: parsed.data.rating,
      title: parsed.data.title?.trim() || null,
      comment: parsed.data.comment.trim(),
      isVerifiedPurchase,
      status: ReviewStatus.PENDING,
    },
  });

  return Response.json(
    {
      review,
      message: "Thank you! Your review has been submitted for moderation.",
    },
    { status: 201 }
  );
}
