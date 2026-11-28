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

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/svg+xml",
]);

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

  if (!(file instanceof File)) {
    return Response.json({ error: "No file provided" }, { status: 400 });
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return Response.json(
      { error: "Unsupported image format. Use PNG, JPG, WebP, AVIF, or SVG." },
      { status: 400 }
    );
  }

  if (file.size > 5 * 1024 * 1024) {
    return Response.json({ error: "File exceeds 5MB limit" }, { status: 400 });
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
