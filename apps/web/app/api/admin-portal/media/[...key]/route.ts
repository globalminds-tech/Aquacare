import { getObjectBuffer, isR2Configured } from "@aquacare/storage";

export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string[] }> }
) {
  if (!isR2Configured()) {
    return Response.json(
      { error: "Cloudflare R2 storage (S3_BUCKET_NAME) is not configured" },
      { status: 503 }
    );
  }

  const { key } = await context.params;
  const objectKey = key.map((s) => decodeURIComponent(s)).join("/");

  try {
    const { body, contentType } = await getObjectBuffer(objectKey);
    return new Response(Buffer.from(body), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return Response.json({ error: "Media object not found" }, { status: 404 });
  }
}
