import { cookies } from "next/headers";
import {
  ADMIN_COOKIE_NAME,
  getSessionUser,
  isAdminRole,
} from "@aquacare/db";
import {
  buildStorageKey,
  getPublicObjectUrl,
  isR2Configured,
  uploadObject,
} from "@aquacare/storage";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
]);

const ALLOWED_VIDEO_TYPES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_BANNER_BYTES = 10 * 1024 * 1024;

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const user = await getSessionUser(cookieStore.get(ADMIN_COOKIE_NAME)?.value);
  if (!user || !isAdminRole(user.role)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isR2Configured()) {
    return Response.json(
      {
        error:
          "Cloudflare R2 storage is not configured. Please set S3_BUCKET_NAME and R2 credentials in .env.",
      },
      { status: 503 }
    );
  }

  const formData = await req.formData();
  const file = formData.get("file");
  const folder = String(formData.get("folder") || "uploads");
  const mediaType = String(formData.get("mediaType") || "image");

  if (!(file instanceof File)) {
    return Response.json({ error: "No file provided" }, { status: 400 });
  }

  const isImage = ALLOWED_IMAGE_TYPES.has(file.type);
  const isVideo = ALLOWED_VIDEO_TYPES.has(file.type);

  if (mediaType === "video") {
    if (!isVideo) {
      return Response.json(
        { error: "Unsupported video format. Use MP4, WebM, or MOV." },
        { status: 400 }
      );
    }
    if (file.size > MAX_VIDEO_BYTES) {
      return Response.json({ error: "Video exceeds 50MB limit" }, { status: 400 });
    }
  } else if (mediaType === "any") {
    if (!isImage && !isVideo) {
      return Response.json(
        { error: "Unsupported file format. Use PNG, JPG, WebP, AVIF, SVG, MP4, WebM, or MOV." },
        { status: 400 }
      );
    }
    const isBanner = folder === "banners";
    const maxBytes = isBanner ? MAX_BANNER_BYTES : isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_BYTES;
    if (file.size > maxBytes) {
      return Response.json(
        {
          error: isBanner
            ? "Banner file exceeds 10MB limit"
            : isVideo
              ? "Video exceeds 50MB limit"
              : "Image exceeds 5MB limit",
        },
        { status: 400 }
      );
    }
  } else {
    if (!isImage) {
      return Response.json(
        { error: "Unsupported image format. Use PNG, JPG, WebP, AVIF, or SVG." },
        { status: 400 }
      );
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return Response.json({ error: "File exceeds 5MB limit" }, { status: 400 });
    }
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const key = buildStorageKey(folder, file.name);

  await uploadObject({
    key,
    body: bytes,
    contentType: file.type,
  });

  return Response.json({
    key,
    url: getPublicObjectUrl(key),
    contentType: file.type,
    size: file.size,
  });
}
