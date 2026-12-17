export type ImageCompressOptions = {
  maxDimension?: number;
  quality?: number;
  maxBytes?: number;
};

const DEFAULT_MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const FOLDER_DEFAULTS: Record<string, { maxDimension: number; quality: number }> = {
  banners: { maxDimension: 3840, quality: 0.96 },
  products: { maxDimension: 1600, quality: 0.88 },
  categories: { maxDimension: 1000, quality: 0.88 },
  brands: { maxDimension: 800, quality: 0.9 },
};

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to decode image"));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Compresses raster images (JPEG/PNG/WebP/AVIF) client-side before upload:
 * - Preserves aspect ratio and never upscales smaller images.
 * - Downscales oversized images (e.g. 6250x6250) to folder-appropriate Retina dimensions.
 * - Encodes as high-quality WebP (preserving alpha transparency) without breaking pixel sharpness.
 */
export async function compressImageForUpload(
  file: File,
  folder = "uploads",
  overrides?: ImageCompressOptions
): Promise<File> {
  if (
    typeof window === "undefined" ||
    !file.type.startsWith("image/") ||
    file.type === "image/svg+xml"
  ) {
    return file;
  }

  const defaults = FOLDER_DEFAULTS[folder] ?? { maxDimension: 1400, quality: 0.88 };
  const maxDimension = overrides?.maxDimension ?? defaults.maxDimension;
  const quality = overrides?.quality ?? defaults.quality;
  const maxBytes = overrides?.maxBytes ?? DEFAULT_MAX_IMAGE_BYTES;

  try {
    const img = await loadImageElement(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) return file;

    const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let outType = "image/webp";
    let ext = "webp";
    let blob = await canvasToBlob(canvas, outType, quality);

    // Fallback to JPEG if browser lacks WebP encoder
    if (!blob || blob.type !== "image/webp") {
      outType = "image/jpeg";
      ext = "jpg";
      blob = await canvasToBlob(canvas, outType, quality);
    }

    if (!blob) return file;

    // Step down quality slightly only if the compressed file still exceeds 5 MB
    for (const q of [0.82, 0.74, 0.65]) {
      if (blob.size <= maxBytes) break;
      const retry = await canvasToBlob(canvas, outType, q);
      if (retry && retry.size < blob.size) {
        blob = retry;
      }
    }

    // If dimensions weren't reduced, original was already <= 5 MB, and compressed is larger, keep original
    if (scale === 1 && file.size <= maxBytes && blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${baseName}.${ext}`, { type: outType });
  } catch {
    return file;
  }
}
