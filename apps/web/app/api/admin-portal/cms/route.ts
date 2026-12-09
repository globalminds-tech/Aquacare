import { z } from "zod";
import { ContactStatus, prisma, resolveInstagramPermalink, TestimonialPlatform } from "@aquacare/db";
import {
  EMAIL_VALIDATION_MESSAGE,
  isValidEmail,
  isValidPhone,
  PHONE_VALIDATION_MESSAGE,
} from "@aquacare/ui/lib/validation";
import { logAdminAudit, requireApiStaffOrAdmin } from "@/lib/admin-auth";

function detectPlatform(url?: string | null): TestimonialPlatform {
  if (!url) return TestimonialPlatform.TEXT;
  const lower = url.toLowerCase();
  if (lower.includes("instagram.com")) return TestimonialPlatform.INSTAGRAM;
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) {
    return TestimonialPlatform.YOUTUBE;
  }
  if (
    /\.(mp4|webm|mov|m4v)(\?|$)/i.test(lower) ||
    lower.includes("/reels/") ||
    lower.includes("/review-videos/")
  ) {
    return TestimonialPlatform.VIDEO;
  }
  return TestimonialPlatform.TEXT;
}

export async function GET() {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const [banners, testimonials, pages, faqs, settings] = await Promise.all([
    prisma.banner.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] }),
    prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.cmsPage.findMany({ where: { slug: { not: "about" } }, orderBy: { slug: "asc" } }),
    prisma.faqItem.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.siteSetting.findMany(),
  ]);

  return Response.json({ banners, testimonials, pages, faqs, settings });
}

const bannerFieldsSchema = z.object({
  title: z.string().min(2),
  subtitle: z.string().optional().nullable(),
  imageUrl: z.string().min(1),
  positionX: z.coerce.number().int().min(0).max(100).default(50),
  positionY: z.coerce.number().int().min(0).max(100).default(50),
  ctaText: z.string().optional().nullable(),
  ctaUrl: z.string().optional().nullable(),
  sortOrder: z.coerce.number().int().default(0),
  isActive: z.boolean().default(true),
  startsAt: z.string().optional().nullable(),
  endsAt: z.string().optional().nullable(),
});

export async function POST(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const section = body?.section;

  if (section === "banner") {
    const parsed = bannerFieldsSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    try {
      const banner = await prisma.banner.create({
        data: {
          ...parsed.data,
          startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
          endsAt: parsed.data.endsAt ? new Date(parsed.data.endsAt) : null,
        },
      });
      await logAdminAudit({ userId: user.id, action: "CREATE_BANNER", entityType: "Banner", entityId: banner.id });
      return Response.json({ banner }, { status: 201 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to create banner";
      return Response.json({ error: msg }, { status: 500 });
    }
  }

  if (section === "testimonial") {
    const schema = z.object({
      embedUrl: z.string().optional().nullable(),
      platform: z.nativeEnum(TestimonialPlatform).optional(),
      targetSection: z.enum(["reel", "review_video", "text"]).optional(),
      authorName: z.string().trim().optional().nullable(),
      authorRole: z.string().trim().optional().nullable(),
      rating: z.coerce.number().int().min(1).max(5).default(5),
      quote: z.string().trim().optional().nullable(),
      thumbnailUrl: z.string().optional().nullable(),
      sortOrder: z.coerce.number().int().default(0),
      isActive: z.boolean().default(true),
    });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    const { targetSection, ...rest } = parsed.data;
    const rawUrl = rest.embedUrl ? rest.embedUrl.replace(/#(review|reel)$/i, "").trim() : null;
    if ((targetSection === "review_video" || targetSection === "reel") && !rawUrl) {
      return Response.json({ error: "Please upload a video or enter a video URL." }, { status: 400 });
    }
    if (targetSection === "text" && !rest.quote) {
      return Response.json({ error: "Please enter a customer review quote." }, { status: 400 });
    }

    let resolvedUrl =
      targetSection === "text" || !rawUrl ? null : await resolveInstagramPermalink(rawUrl);
    const platform =
      targetSection === "text"
        ? TestimonialPlatform.TEXT
        : rest.platform || detectPlatform(resolvedUrl);

    if (resolvedUrl && targetSection === "review_video") {
      resolvedUrl = `${resolvedUrl}#review`;
    } else if (resolvedUrl && targetSection === "reel") {
      resolvedUrl = `${resolvedUrl}#reel`;
    }

    const testimonial = await prisma.testimonial.create({
      data: {
        ...rest,
        authorName: rest.authorName || "Verified Customer",
        embedUrl: resolvedUrl,
        platform,
      },
    });
    await logAdminAudit({ userId: user.id, action: "CREATE_TESTIMONIAL", entityType: "Testimonial", entityId: testimonial.id });
    return Response.json({ testimonial }, { status: 201 });
  }

  if (section === "page") {
    const schema = z.object({
      slug: z.string().min(2),
      title: z.string().min(2),
      content: z.string().min(5),
      metaTitle: z.string().optional().nullable(),
      metaDescription: z.string().optional().nullable(),
      isPublished: z.boolean().default(true),
    });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    if (parsed.data.slug === "about") {
      return Response.json({ error: "The /about page is managed statically in code." }, { status: 400 });
    }
    const page = await prisma.cmsPage.upsert({
      where: { slug: parsed.data.slug },
      update: parsed.data,
      create: parsed.data,
    });
    await logAdminAudit({ userId: user.id, action: "SAVE_CMS_PAGE", entityType: "CmsPage", entityId: page.id });
    return Response.json({ page });
  }

  if (section === "faq") {
    const schema = z.object({
      category: z.string().default("General"),
      question: z.string().min(3),
      answer: z.string().min(3),
      sortOrder: z.coerce.number().int().default(0),
    });
    const parsed = schema.safeParse(body);
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
    const faq = await prisma.faqItem.create({ data: parsed.data });
    return Response.json({ faq }, { status: 201 });
  }

  if (section === "setting" && (user.role === "ADMIN" || body?.key === "expert_guidance")) {
    const key = String(body?.key || "");
    if (!key) return Response.json({ error: "Missing setting key" }, { status: 400 });
    if (key === "company" && body?.value && typeof body.value === "object") {
      const v = body.value as Record<string, unknown>;
      const email = String(v.email ?? "").trim();
      const phonePrimary = String(v.phonePrimary ?? "").trim();
      const whatsapp = String(v.whatsapp ?? "").trim();
      if (email && !isValidEmail(email)) {
        return Response.json({ error: EMAIL_VALIDATION_MESSAGE }, { status: 400 });
      }
      if (phonePrimary && !isValidPhone(phonePrimary)) {
        return Response.json(
          { error: `Primary Phone: ${PHONE_VALIDATION_MESSAGE}` },
          { status: 400 }
        );
      }
      if (whatsapp && !isValidPhone(whatsapp)) {
        return Response.json(
          { error: `WhatsApp: ${PHONE_VALIDATION_MESSAGE}` },
          { status: 400 }
        );
      }
    }
    const setting = await prisma.siteSetting.upsert({
      where: { key },
      update: { value: body.value as object },
      create: { key, value: body.value as object },
    });
    await logAdminAudit({ userId: user.id, action: "UPDATE_SETTING", entityType: "SiteSetting", entityId: key });
    return Response.json({ setting });
  }

  if (section === "contact_status" && body?.id) {
    const msg = await prisma.contactMessage.update({
      where: { id: body.id },
      data: { status: body.status as ContactStatus },
    });
    return Response.json({ message: msg });
  }

  return Response.json({ error: "Unsupported CMS action" }, { status: 400 });
}

export async function PATCH(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (body?.section === "testimonial") {
    const schema = z.object({
      id: z.string().min(1),
      targetSection: z.enum(["reel", "review_video"]),
    });
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return Response.json({ error: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
    }
    const existing = await prisma.testimonial.findUnique({ where: { id: parsed.data.id } });
    if (!existing) {
      return Response.json({ error: "Testimonial not found" }, { status: 404 });
    }
    const cleanUrl = existing.embedUrl ? existing.embedUrl.replace(/#(review|reel)$/i, "").trim() : null;
    if (!cleanUrl) {
      return Response.json({ error: "Video URL missing" }, { status: 400 });
    }
    const nextUrl =
      parsed.data.targetSection === "review_video" ? `${cleanUrl}#review` : `${cleanUrl}#reel`;
    const testimonial = await prisma.testimonial.update({
      where: { id: existing.id },
      data: { embedUrl: nextUrl },
    });
    await logAdminAudit({ userId: user.id, action: "UPDATE_TESTIMONIAL", entityType: "Testimonial", entityId: testimonial.id });
    return Response.json({ testimonial });
  }

  if (body?.section !== "banner") {
    return Response.json({ error: "Unsupported CMS action" }, { status: 400 });
  }

  const parsed = bannerFieldsSchema.extend({ id: z.string().min(1) }).safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message || "Invalid payload" }, { status: 400 });
  }

  const { id, startsAt, endsAt, ...rest } = parsed.data;
  const existing = await prisma.banner.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Banner not found" }, { status: 404 });
  }

  try {
    const banner = await prisma.banner.update({
      where: { id },
      data: {
        ...rest,
        ...(startsAt !== undefined ? { startsAt: startsAt ? new Date(startsAt) : null } : {}),
        ...(endsAt !== undefined ? { endsAt: endsAt ? new Date(endsAt) : null } : {}),
      },
    });

    await logAdminAudit({ userId: user.id, action: "UPDATE_BANNER", entityType: "Banner", entityId: banner.id });
    return Response.json({ banner });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update banner";
    return Response.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await requireApiStaffOrAdmin();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const section = url.searchParams.get("section");
  const id = url.searchParams.get("id");
  if (!id || !section) return Response.json({ error: "Missing params" }, { status: 400 });

  if (section === "banner") await prisma.banner.delete({ where: { id } });
  else if (section === "testimonial") await prisma.testimonial.delete({ where: { id } });
  else if (section === "faq") await prisma.faqItem.delete({ where: { id } });

  return Response.json({ ok: true });
}
