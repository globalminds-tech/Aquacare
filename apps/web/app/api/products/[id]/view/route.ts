import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { hashVisitorIdentity, prisma, VISITOR_COOKIE_NAME } from "@aquacare/db";

const BOT_REGEX = /bot|crawler|spider|slurp|bingpreview|headless|lighthouse|googlebot/i;

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const hdrs = await headers();
  const ua = hdrs.get("user-agent") || "";
  if (BOT_REGEX.test(ua)) {
    return Response.json({ ignored: true });
  }

  const cookieStore = await cookies();
  let vid = cookieStore.get(VISITOR_COOKIE_NAME)?.value;
  if (!vid) {
    vid = crypto.randomBytes(16).toString("hex");
    cookieStore.set(VISITOR_COOKIE_NAME, vid, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 365 * 86400,
    });
  }

  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "0.0.0.0";
  const visitorHash = hashVisitorIdentity(`${vid}:${ip}`);
  const viewDate = new Date().toISOString().slice(0, 10);

  const existing = await prisma.productView.findUnique({
    where: {
      productId_visitorHash_viewDate: {
        productId: id,
        visitorHash,
        viewDate,
      },
    },
  });

  if (!existing) {
    await prisma.$transaction([
      prisma.productView.create({
        data: { productId: id, visitorHash, viewDate },
      }),
      prisma.product.update({
        where: { id },
        data: { viewCount: { increment: 1 } },
      }),
    ]);
  }

  const prod = await prisma.product.findUnique({
    where: { id },
    select: { viewCount: true },
  });

  return Response.json({ viewCount: prod?.viewCount ?? 0, counted: !existing });
}
