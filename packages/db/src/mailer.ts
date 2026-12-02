import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";
import { formatINR } from "./pricing";

const globalForMailer = globalThis as unknown as {
  mailTransporter?: Transporter;
  mailTransportKey?: string;
};

function ensureRootEnvLoaded() {
  if (process.env.MAIL_SERVER && process.env.MAIL_USERNAME && process.env.MAIL_PASSWORD) {
    return;
  }
  if (typeof process.loadEnvFile !== "function") return;
  for (const candidate of [
    path.resolve(process.cwd(), "../../.env"),
    path.resolve(process.cwd(), "../.env"),
    path.resolve(process.cwd(), ".env"),
  ]) {
    if (fs.existsSync(candidate)) {
      process.loadEnvFile(candidate);
      break;
    }
  }
}

function getMailConfig() {
  ensureRootEnvLoaded();
  const host = process.env.MAIL_SERVER?.trim() || "";
  const port = Number(process.env.MAIL_PORT || 465);
  const useTls = String(process.env.MAIL_USE_TLS || "True").toLowerCase() === "true";
  const user = process.env.MAIL_USERNAME?.trim() || "";
  const pass = process.env.MAIL_PASSWORD?.trim() || "";
  return { host, port, useTls, user, pass };
}

export function isMailConfigured(): boolean {
  const cfg = getMailConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

function getTransporter(): Transporter | null {
  const cfg = getMailConfig();
  if (!cfg.host || !cfg.user || !cfg.pass) return null;

  const cacheKey = `${cfg.host}:${cfg.port}:${cfg.useTls}:${cfg.user}`;
  if (!globalForMailer.mailTransporter || globalForMailer.mailTransportKey !== cacheKey) {
    globalForMailer.mailTransporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.port === 465,
      requireTLS: cfg.port !== 465 && cfg.useTls,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    globalForMailer.mailTransportKey = cacheKey;
  }
  return globalForMailer.mailTransporter;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function sendEmailSafe(options: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<{ sent: boolean; skipped?: boolean; error?: string }> {
  const transporter = getTransporter();
  const fromEmail = process.env.MAIL_USERNAME?.trim();
  if (!transporter || !fromEmail) {
    console.warn("[mailer] Skipping email: MAIL_SERVER / MAIL_USERNAME / MAIL_PASSWORD not configured");
    return { sent: false, skipped: true };
  }

  try {
    await transporter.sendMail({
      from: `"AquaCareShop.com" <${fromEmail}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    return { sent: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to send email";
    console.error("[mailer] Email delivery failed:", message);
    return { sent: false, error: message };
  }
}

export async function sendLoginSuccessEmail(params: {
  to: string;
  name: string;
  portal: "Storefront" | "Admin Portal";
  role?: string;
  ipAddress?: string | null;
}) {
  const loginTime = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

  const safeName = escapeHtml(params.name || "Customer");
  const safeEmail = escapeHtml(params.to);
  const safePortal = escapeHtml(params.portal);
  const safeRole = params.role ? escapeHtml(params.role) : null;
  const safeIp = params.ipAddress ? escapeHtml(params.ipAddress) : "Not recorded";

  const subject = `Login Successful — AquaCareShop.com (${params.portal})`;

  const text = [
    `Hi ${params.name || "Customer"},`,
    "",
    `Your login to Aqua Care Hi-Tech Systems (${params.portal}) was successful.`,
    "",
    `Account: ${params.to}`,
    `Portal: ${params.portal}`,
    ...(params.role ? [`Role: ${params.role}`] : []),
    `Time: ${loginTime} IST`,
    `IP Address: ${params.ipAddress || "Not recorded"}`,
    "",
    "If this wasn't you, please change your password or contact support immediately.",
    "— Aqua Care Hi-Tech Systems (AquaCareShop.com)",
  ].join("\n");

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#F4F8FD;padding:24px;color:#0F172A;">
      <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
        <div style="background:#01127E;color:#FFFFFF;padding:20px 24px;">
          <p style="margin:0;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#BAE6FD;">Aqua Care Hi-Tech Systems</p>
          <h1 style="margin:6px 0 0;font-size:20px;">Login Successful</h1>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.6;">
          <p style="margin-top:0;">Hi <strong>${safeName}</strong>,</p>
          <p>Your sign-in to <strong>AquaCareShop.com (${safePortal})</strong> was successful.</p>
          <table style="width:100%;border-collapse:collapse;margin:16px 0;background:#F8FBFF;border-radius:10px;">
            <tr>
              <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#64748B;width:130px;">Account</td>
              <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-weight:600;">${safeEmail}</td>
            </tr>
            <tr>
              <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#64748B;">Portal</td>
              <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-weight:600;">${safePortal}</td>
            </tr>
            ${
              safeRole
                ? `<tr>
                    <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#64748B;">Role</td>
                    <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-weight:600;">${safeRole}</td>
                  </tr>`
                : ""
            }
            <tr>
              <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;color:#64748B;">Time</td>
              <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;">${escapeHtml(loginTime)} IST</td>
            </tr>
            <tr>
              <td style="padding:10px 14px;color:#64748B;">IP Address</td>
              <td style="padding:10px 14px;font-family:monospace;">${safeIp}</td>
            </tr>
          </table>
          <p style="margin-bottom:0;color:#64748B;font-size:12px;">
            If you did not initiate this sign-in, please reset your password or contact support right away.
          </p>
        </div>
      </div>
    </div>
  `;

  return sendEmailSafe({ to: params.to, subject, html, text });
}

export async function sendOrderSummaryEmail(params: {
  to: string;
  customerName: string;
  orderNumber: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentId?: string | null;
  subtotal: number;
  discountTotal: number;
  couponCode?: string | null;
  couponDiscount: number;
  gstTotal: number;
  shippingFee: number;
  grandTotal: number;
  shippingAddress: Record<string, string>;
  items: Array<{
    title: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
}) {
  const safeCustomer = escapeHtml(params.customerName || "Customer");
  const safeOrderNum = escapeHtml(params.orderNumber);
  const safePayId = params.paymentId ? escapeHtml(params.paymentId) : null;
  const addr = params.shippingAddress || {};

  const addressLine = [
    addr.fullName,
    addr.line1,
    addr.line2,
    [addr.city, addr.state, addr.pincode].filter(Boolean).join(", "),
    addr.phone ? `Phone: ${addr.phone}` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const itemRowsHtml = params.items
    .map(
      (it) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #E2E8F0;">
          <div style="font-weight:600;color:#0F172A;">${escapeHtml(it.title)}</div>
          <div style="font-size:12px;color:#64748B;">SKU: ${escapeHtml(it.sku)}</div>
        </td>
        <td style="padding:10px 12px;border-bottom:1px solid #E2E8F0;text-align:center;">${it.quantity}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E2E8F0;text-align:right;">${escapeHtml(formatINR(it.unitPrice))}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #E2E8F0;text-align:right;font-weight:600;">${escapeHtml(formatINR(it.lineTotal))}</td>
      </tr>`
    )
    .join("");

  const itemsText = params.items
    .map((it) => `- ${it.title} (${it.sku}) x${it.quantity} = ${formatINR(it.lineTotal)}`)
    .join("\n");

  const subject = `Payment Successful & Order Summary — ${params.orderNumber} | AquaCareShop.com`;

  const text = [
    `Hi ${params.customerName || "Customer"},`,
    "",
    `Thank you! Your payment for order ${params.orderNumber} was successful.`,
    ...(params.paymentId ? [`Payment ID: ${params.paymentId}`] : []),
    `Payment Method: ${params.paymentMethod} (${params.paymentStatus})`,
    "",
    "Order Summary:",
    itemsText,
    "",
    `Subtotal: ${formatINR(params.subtotal)}`,
    ...(params.couponDiscount > 0
      ? [`Coupon (${params.couponCode || ""}): -${formatINR(params.couponDiscount)}`]
      : []),
    `Shipping: ${params.shippingFee === 0 ? "Free" : formatINR(params.shippingFee)}`,
    `Included GST: ${formatINR(params.gstTotal)}`,
    `Grand Total Paid: ${formatINR(params.grandTotal)}`,
    "",
    `Shipping Address: ${addressLine}`,
    "",
    "— Aqua Care Hi-Tech Systems (AquaCareShop.com)",
  ].join("\n");

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;background:#F4F8FD;padding:24px;color:#0F172A;">
      <div style="max-width:640px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
        <div style="background:#01127E;color:#FFFFFF;padding:22px 24px;">
          <p style="margin:0;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#BAE6FD;">Aqua Care Hi-Tech Systems</p>
          <h1 style="margin:6px 0 0;font-size:20px;">Payment Successful &amp; Order Confirmed</h1>
          <p style="margin:6px 0 0;font-size:13px;color:#E0F2FE;">Order #<strong>${safeOrderNum}</strong></p>
        </div>
        <div style="padding:24px;font-size:14px;line-height:1.6;">
          <p style="margin-top:0;">Hi <strong>${safeCustomer}</strong>,</p>
          <p>We have received your payment and confirmed your order. Below is your complete order summary.</p>

          <div style="background:#ECFDF5;border:1px solid #A7F3D0;border-radius:12px;padding:12px 16px;margin:16px 0;font-size:13px;">
            <div><strong>Payment Status:</strong> ${escapeHtml(params.paymentStatus)} (${escapeHtml(params.paymentMethod)})</div>
            ${safePayId ? `<div><strong>Payment Reference:</strong> <span style="font-family:monospace;">${safePayId}</span></div>` : ""}
          </div>

          <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;">
            <thead>
              <tr style="background:#EFF6FF;text-align:left;color:#1E3A8A;">
                <th style="padding:10px 12px;">Item</th>
                <th style="padding:10px 12px;text-align:center;">Qty</th>
                <th style="padding:10px 12px;text-align:right;">Unit Price</th>
                <th style="padding:10px 12px;text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemRowsHtml}
            </tbody>
          </table>

          <div style="border-top:1px solid #E2E8F0;padding-top:12px;text-align:right;font-size:13px;line-height:1.8;">
            <div>Subtotal: <strong>${escapeHtml(formatINR(params.subtotal))}</strong></div>
            ${
              params.couponDiscount > 0
                ? `<div style="color:#15803D;">Coupon (${escapeHtml(params.couponCode || "")}): -${escapeHtml(formatINR(params.couponDiscount))}</div>`
                : ""
            }
            <div>Shipping: <strong>${params.shippingFee === 0 ? "Free" : escapeHtml(formatINR(params.shippingFee))}</strong></div>
            <div style="color:#64748B;">Included GST: ${escapeHtml(formatINR(params.gstTotal))}</div>
            <div style="font-size:17px;color:#01127E;margin-top:4px;">Grand Total Paid: <strong>${escapeHtml(formatINR(params.grandTotal))}</strong></div>
          </div>

          <div style="margin-top:20px;padding:14px 16px;background:#F8FBFF;border:1px solid #E2E8F0;border-radius:12px;font-size:13px;">
            <div style="font-weight:700;margin-bottom:4px;">Delivery Details</div>
            <div style="color:#334155;">${escapeHtml(addressLine)}</div>
          </div>

          <p style="margin:20px 0 0;color:#64748B;font-size:12px;">
            Thank you for shopping with AquaCareShop.com!
          </p>
        </div>
      </div>
    </div>
  `;

  return sendEmailSafe({ to: params.to, subject, html, text });
}

type OrderEmailSource = {
  orderNumber: string;
  guestEmail: string | null;
  user?: { name: string; email: string } | null;
  shippingAddress: unknown;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: number | { toNumber(): number } | string;
  discountTotal: number | { toNumber(): number } | string;
  couponCode: string | null;
  couponDiscount: number | { toNumber(): number } | string;
  gstTotal: number | { toNumber(): number } | string;
  shippingFee: number | { toNumber(): number } | string;
  grandTotal: number | { toNumber(): number } | string;
  items: Array<{
    title: string;
    sku: string;
    quantity: number;
    unitPrice: number | { toNumber(): number } | string;
    lineTotal: number | { toNumber(): number } | string;
  }>;
};

export async function sendOrderPaidEmail(order: OrderEmailSource, paymentId?: string | null) {
  const recipient = order.guestEmail || order.user?.email;
  if (!recipient) return { sent: false, skipped: true };

  const addr = (order.shippingAddress || {}) as Record<string, string>;
  return sendOrderSummaryEmail({
    to: recipient,
    customerName: addr.fullName || order.user?.name || "Customer",
    orderNumber: order.orderNumber,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paymentId,
    subtotal: Number(order.subtotal),
    discountTotal: Number(order.discountTotal),
    couponCode: order.couponCode,
    couponDiscount: Number(order.couponDiscount),
    gstTotal: Number(order.gstTotal),
    shippingFee: Number(order.shippingFee),
    grandTotal: Number(order.grandTotal),
    shippingAddress: addr,
    items: order.items.map((it) => ({
      title: it.title,
      sku: it.sku,
      quantity: it.quantity,
      unitPrice: Number(it.unitPrice),
      lineTotal: Number(it.lineTotal),
    })),
  });
}
