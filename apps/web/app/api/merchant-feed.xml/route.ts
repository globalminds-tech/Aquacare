import { getEnrichedProducts } from "@/lib/catalog";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function toAbsoluteUrl(url: string, origin: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
}

export async function GET(req: Request) {
  const reqUrl = new URL(req.url);
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    `${reqUrl.protocol}//${reqUrl.host}`;

  const products = await getEnrichedProducts();

  const itemsXml = products
    .filter((p) => p.images.length > 0 && p.pricing.effectivePrice > 0)
    .map((p) => {
      const productUrl = `${origin}/products/${p.slug}`;
      const mainImage = toAbsoluteUrl(p.images[0]!.url, origin);
      const extraImages = p.images
        .slice(1, 5)
        .map((img) => toAbsoluteUrl(img.url, origin))
        .filter(Boolean);

      const mrp = p.pricing.mrp;
      const effective = p.pricing.effectivePrice;
      const hasDiscount = mrp > effective;

      const description = (p.description || p.name).trim().slice(0, 5000);

      const lines = [
        "    <item>",
        `      <g:id>${escapeXml(p.sku || p.id)}</g:id>`,
        `      <g:title>${escapeXml(p.name.slice(0, 150))}</g:title>`,
        `      <g:description>${escapeXml(description)}</g:description>`,
        `      <g:link>${escapeXml(productUrl)}</g:link>`,
        `      <g:image_link>${escapeXml(mainImage)}</g:image_link>`,
        ...extraImages.map(
          (imgUrl) => `      <g:additional_image_link>${escapeXml(imgUrl)}</g:additional_image_link>`
        ),
        `      <g:availability>${p.stock.availableStock > 0 ? "in_stock" : "out_of_stock"}</g:availability>`,
        `      <g:price>${hasDiscount ? mrp : effective} INR</g:price>`,
        ...(hasDiscount ? [`      <g:sale_price>${effective} INR</g:sale_price>`] : []),
        `      <g:brand>${escapeXml(p.brand.name)}</g:brand>`,
        `      <g:product_type>${escapeXml(p.category.name)}</g:product_type>`,
        ...(p.sku ? [`      <g:mpn>${escapeXml(p.sku)}</g:mpn>`] : []),
        "      <g:condition>new</g:condition>",
        "      <g:identifier_exists>false</g:identifier_exists>",
        "    </item>",
      ];

      return lines.join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>AquaCareShop.com Product Feed</title>
    <link>${escapeXml(origin)}</link>
    <description>Water Purifiers, RO Systems &amp; Genuine Spares</description>
${itemsXml}
  </channel>
</rss>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
    },
  });
}
