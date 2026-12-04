import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { prisma } from "@aquacare/db";
import { requireApiStaffOrAdmin } from "@/lib/admin-auth";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await context.params;
  const type = new URL(req.url).searchParams.get("type") === "slip" ? "slip" : "invoice";

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, user: { select: { name: true, email: true, phone: true } } },
  });
  if (!order) return Response.json({ error: "Order not found" }, { status: 404 });

  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595, 842]); // A4
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0.04, 0.07, 0.63);
  const ink = rgb(0.06, 0.09, 0.25);
  const muted = rgb(0.3, 0.35, 0.47);

  let y = 795;
  page.drawText("AQUA CARE HI-TECH SYSTEMS (AquaCareShop.com)", {
    x: 42,
    y,
    size: 15,
    font: bold,
    color: navy,
  });
  y -= 18;
  page.drawText(
    "15A, Shasthir Nagar Main Road, Adambakkam, Chennai - 600088 | GSTIN: 33AABCA8812K1Z9",
    { x: 42, y, size: 9, font, color: muted }
  );
  y -= 14;
  page.drawText("Phone: +91-7810002366 | Email: aquacarehs@gmail.com", {
    x: 42,
    y,
    size: 9,
    font,
    color: muted,
  });

  y -= 28;
  page.drawText(type === "slip" ? "PACKING SLIP" : "TAX INVOICE (GST)", {
    x: 42,
    y,
    size: 14,
    font: bold,
    color: ink,
  });

  page.drawText(`Order #: ${order.orderNumber}`, {
    x: 380,
    y,
    size: 10,
    font: bold,
    color: ink,
  });
  y -= 15;
  page.drawText(
    `Date: ${order.createdAt.toLocaleDateString("en-IN")} | Status: ${order.status}`,
    { x: 380, y, size: 9, font, color: muted }
  );

  const addr = order.shippingAddress as Record<string, string>;
  y -= 28;
  page.drawText("Ship To:", { x: 42, y, size: 10, font: bold, color: ink });
  y -= 14;
  page.drawText(
    `${addr.fullName || order.user?.name || "Customer"} (${addr.phone || order.guestPhone || ""})`,
    { x: 42, y, size: 10, font, color: ink }
  );
  y -= 14;
  page.drawText(
    `${addr.line1 || ""}, ${addr.line2 ? `${addr.line2}, ` : ""}${addr.city || ""}, ${addr.state || ""} - ${addr.pincode || ""}`,
    { x: 42, y, size: 9, font, color: muted }
  );

  if (order.trackingNumber) {
    y -= 14;
    page.drawText(
      `Courier: ${order.courierName || "Partner"} | Tracking: ${order.trackingNumber}`,
      { x: 42, y, size: 9, font: bold, color: navy }
    );
  }

  y -= 28;
  page.drawRectangle({ x: 42, y: y - 4, width: 510, height: 20, color: rgb(0.92, 0.96, 1) });
  page.drawText("Item / SKU", { x: 48, y: y + 2, size: 9, font: bold, color: ink });
  page.drawText("Qty", { x: 350, y: y + 2, size: 9, font: bold, color: ink });
  if (type === "invoice") {
    page.drawText("Unit (INR)", { x: 400, y: y + 2, size: 9, font: bold, color: ink });
    page.drawText("Total (INR)", { x: 480, y: y + 2, size: 9, font: bold, color: ink });
  }

  y -= 20;
  for (const item of order.items) {
    const label = `${item.title.slice(0, 48)} (${item.sku})`;
    page.drawText(label, { x: 48, y, size: 9, font, color: ink });
    page.drawText(String(item.quantity), { x: 355, y, size: 9, font, color: ink });
    if (type === "invoice") {
      page.drawText(`Rs. ${Number(item.unitPrice).toLocaleString("en-IN")}`, {
        x: 400,
        y,
        size: 9,
        font,
        color: ink,
      });
      page.drawText(`Rs. ${Number(item.lineTotal).toLocaleString("en-IN")}`, {
        x: 480,
        y,
        size: 9,
        font: bold,
        color: ink,
      });
    }
    y -= 18;
  }

  if (type === "invoice") {
    y -= 18;
    page.drawText(`Subtotal: Rs. ${Number(order.subtotal).toLocaleString("en-IN")}`, {
      x: 380,
      y,
      size: 10,
      font,
      color: ink,
    });
    y -= 15;
    page.drawText(`Included GST (18%): Rs. ${Number(order.gstTotal).toLocaleString("en-IN")}`, {
      x: 380,
      y,
      size: 9,
      font,
      color: muted,
    });
    y -= 15;
    page.drawText(`Coupon Discount: -Rs. ${Number(order.couponDiscount).toLocaleString("en-IN")}`, {
      x: 380,
      y,
      size: 9,
      font,
      color: muted,
    });
    y -= 18;
    page.drawText(`Grand Total: Rs. ${Number(order.grandTotal).toLocaleString("en-IN")}`, {
      x: 380,
      y,
      size: 12,
      font: bold,
      color: navy,
    });
  }

  page.drawText(
    "Thank you for choosing AquaCareShop.com! Standard installation scheduled within 24-48 hours.",
    { x: 42, y: 48, size: 9, font, color: muted }
  );

  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${order.orderNumber}-${type}.pdf"`,
    },
  });
}
