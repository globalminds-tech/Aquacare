import { z } from "zod";
import { resolveCart } from "@/lib/auth";
import { reconcileRazorpayPayment } from "@/lib/razorpay";

const schema = z.object({
  orderId: z.string().min(1),
});

export async function POST(req: Request) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: "Invalid orderId" }, { status: 400 });
  }

  const { cart } = await resolveCart(false);
  const result = await reconcileRazorpayPayment(parsed.data.orderId, cart?.id);
  return Response.json(result);
}
