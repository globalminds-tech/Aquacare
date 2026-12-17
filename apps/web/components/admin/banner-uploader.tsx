"use client";

import * as React from "react";
import { Crop, UploadCloud, X } from "lucide-react";
import { Input } from "@aquacare/ui/components/ui/input";
import { Button } from "@aquacare/ui/components/ui/button";

const TARGET_WIDTH = 1903;
const TARGET_HEIGHT = 595;
const TARGET_RATIO = TARGET_WIDTH / TARGET_HEIGHT;
const MAX_BANNER_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 20 * 1024 * 1024;

type CropState = {
  file: File;
  objectUrl: string;
  natWidth: number;
  natHeight: number;
  zoom: number;
  panX: number;
  panY: number;
};

function computeCropRect(crop: CropState) {
  const { natWidth, natHeight, zoom, panX, panY } = crop;
  const srcRatio = natWidth / natHeight;

  const baseW = srcRatio > TARGET_RATIO ? natHeight * TARGET_RATIO : natWidth;
  const baseH = srcRatio > TARGET_RATIO ? natHeight : natWidth / TARGET_RATIO;

  const cropW = baseW / zoom;
  const cropH = baseH / zoom;
  const maxOffsetX = Math.max(0, natWidth - cropW);
  const maxOffsetY = Math.max(0, natHeight - cropH);

  const sx = maxOffsetX * (panX / 100);
  const sy = maxOffsetY * (panY / 100);

  return { cropW, cropH, maxOffsetX, maxOffsetY, sx, sy };
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

export function BannerUploader({
  value,
  onChange,
  onCropApplied,
}: {
  value: string;
  onChange: (url: string) => void;
  onCropApplied?: () => void;
}) {
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [crop, setCrop] = React.useState<CropState | null>(null);

  const inputRef = React.useRef<HTMLInputElement>(null);
  const frameRef = React.useRef<HTMLDivElement>(null);
  const imgRef = React.useRef<HTMLImageElement>(null);
  const dragRef = React.useRef<{
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  React.useEffect(() => {
    const url = crop?.objectUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [crop?.objectUrl]);

  async function uploadFileToR2(file: File) {
    setError(null);
    const isVideo = file.type.startsWith("video/");
    const limit = isVideo ? MAX_VIDEO_BYTES : MAX_BANNER_BYTES;
    if (file.size > limit) {
      setError(isVideo ? "Video exceeds 20MB limit" : "Banner file exceeds 10MB limit");
      return false;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "banners");
      fd.append("mediaType", "any");
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return false;
      }
      onChange(data.url);
      return true;
    } catch {
      setError("Upload failed");
      return false;
    } finally {
      setUploading(false);
    }
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);

    const isVideo = file.type.startsWith("video/");
    const isSvg = file.type === "image/svg+xml";

    if (isVideo || isSvg) {
      await uploadFileToR2(file);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Unsupported file format. Use PNG, JPG, WebP, SVG, or MP4/WebM/MOV video.");
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const probe = new window.Image();
    probe.onload = () => {
      setCrop({
        file,
        objectUrl,
        natWidth: probe.naturalWidth || TARGET_WIDTH,
        natHeight: probe.naturalHeight || TARGET_HEIGHT,
        zoom: 1,
        panX: 50,
        panY: 50,
      });
    };
    probe.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      setError("Could not read selected image file.");
    };
    probe.src = objectUrl;
  }

  async function handleCropAndUpload() {
    if (!crop || !imgRef.current) return;
    setError(null);
    setUploading(true);

    try {
      const { sx, sy, cropW, cropH } = computeCropRect(crop);
      const useHiDpi = cropW >= TARGET_WIDTH * 1.5 && cropH >= TARGET_HEIGHT * 1.5;
      const outW = useHiDpi ? TARGET_WIDTH * 2 : TARGET_WIDTH;
      const outH = useHiDpi ? TARGET_HEIGHT * 2 : TARGET_HEIGHT;

      const renderCropped = async (w: number, h: number) => {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return null;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(imgRef.current!, sx, sy, cropW, cropH, 0, 0, w, h);

        let mime = "image/png";
        let ext = "png";
        let blob = await canvasToBlob(canvas, mime);
        if (blob && blob.size > MAX_BANNER_BYTES) {
          mime = "image/webp";
          ext = "webp";
          blob = await canvasToBlob(canvas, mime, 0.98);
        }
        return blob ? { blob, mime, ext } : null;
      };

      let result = await renderCropped(outW, outH);
      if (result && useHiDpi && result.blob.size > MAX_BANNER_BYTES) {
        result = await renderCropped(TARGET_WIDTH, TARGET_HEIGHT);
      }

      if (!result) {
        setError("Failed to export cropped banner.");
        setUploading(false);
        return;
      }

      const baseName = crop.file.name.replace(/\.[^.]+$/, "") || "hero-banner";
      const croppedFile = new File([result.blob], `${baseName}-${outW}x${outH}.${result.ext}`, {
        type: result.mime,
      });

      const ok = await uploadFileToR2(croppedFile);
      if (ok) {
        setCrop(null);
        onCropApplied?.();
      }
    } catch {
      setError("Failed to crop and upload banner.");
      setUploading(false);
    }
  }

  async function handleUploadOriginal() {
    if (!crop) return;
    const ok = await uploadFileToR2(crop.file);
    if (ok) setCrop(null);
  }

  const rectMetrics = crop ? computeCropRect(crop) : null;

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Upload hero banner (1903×595 px PNG / video) or paste URL"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={handleFileSelect}
        />
        <Button
          type="button"
          variant="outline"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="shrink-0 gap-1.5"
        >
          <UploadCloud className="size-4" />
          {uploading ? "Uploading..." : "Upload & Crop"}
        </Button>
      </div>

      {/* Size Information for Customer / Admin Understanding */}
      <div className="rounded-xl border border-sky-200/80 bg-secondary/40 px-3.5 py-2.5 text-xs space-y-1.5">
        <p className="font-bold text-foreground">Hero Banner Specifications</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
          <p><span className="font-semibold text-foreground">Width:</span> 1903 pixels</p>
          <p><span className="font-semibold text-foreground">Height:</span> 595 pixels</p>
          <p><span className="font-semibold text-foreground">Aspect Ratio:</span> 3.2:1</p>
          <p><span className="font-semibold text-foreground">Format:</span> PNG</p>
          <p><span className="font-semibold text-foreground">File Size:</span> 1.17 MB</p>
          <p><span className="font-semibold text-foreground">Resolution:</span> 1903 × 595 px</p>
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {/* Interactive Crop & Preview Modal */}
      {crop && rectMetrics && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-4xl rounded-2xl border border-border bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                  <Crop className="size-4 text-primary" />
                  Preview &amp; Crop Hero Banner
                </h3>
                <p className="text-xs text-muted-foreground">
                  Drag inside the frame to adjust positioning for{" "}
                  <strong>1903 × 595 px (~3.2:1 PNG)</strong>.
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close cropper"
                onClick={() => setCrop(null)}
                disabled={uploading}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="p-5 space-y-4">
              {/* Crop Frame */}
              <div
                ref={frameRef}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  dragRef.current = {
                    startX: e.clientX,
                    startY: e.clientY,
                    startPanX: crop.panX,
                    startPanY: crop.panY,
                  };
                }}
                onPointerMove={(e) => {
                  if (!dragRef.current || !frameRef.current) return;
                  const box = frameRef.current.getBoundingClientRect();
                  const dx = e.clientX - dragRef.current.startX;
                  const dy = e.clientY - dragRef.current.startY;
                  const { cropW, cropH, maxOffsetX, maxOffsetY } = computeCropRect(crop);

                  let nextPanX = dragRef.current.startPanX;
                  let nextPanY = dragRef.current.startPanY;

                  if (maxOffsetX > 0 && box.width > 0) {
                    const deltaX = -(dx / box.width) * (cropW / maxOffsetX) * 100;
                    nextPanX = Math.min(100, Math.max(0, Math.round(dragRef.current.startPanX + deltaX)));
                  }
                  if (maxOffsetY > 0 && box.height > 0) {
                    const deltaY = -(dy / box.height) * (cropH / maxOffsetY) * 100;
                    nextPanY = Math.min(100, Math.max(0, Math.round(dragRef.current.startPanY + deltaY)));
                  }

                  setCrop((prev) => (prev ? { ...prev, panX: nextPanX, panY: nextPanY } : null));
                }}
                onPointerUp={() => {
                  dragRef.current = null;
                }}
                onPointerCancel={() => {
                  dragRef.current = null;
                }}
                className="relative w-full aspect-[1903/595] rounded-xl overflow-hidden border-2 border-primary/60 bg-slate-900 select-none touch-none cursor-grab active:cursor-grabbing shadow-inner"
              >
                <img
                  ref={imgRef}
                  src={crop.objectUrl}
                  alt="Crop preview"
                  draggable={false}
                  style={{
                    position: "absolute",
                    maxWidth: "none",
                    width: `${(crop.natWidth / rectMetrics.cropW) * 100}%`,
                    height: `${(crop.natHeight / rectMetrics.cropH) * 100}%`,
                    left: `${-(rectMetrics.sx / rectMetrics.cropW) * 100}%`,
                    top: `${-(rectMetrics.sy / rectMetrics.cropH) * 100}%`,
                  }}
                />
                {/* Rule-of-thirds subtle crop grid */}
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="border border-white/15" />
                  ))}
                </div>
                <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-black/75 px-2.5 py-1 text-[11px] font-mono text-white">
                  Output: {TARGET_WIDTH} × {TARGET_HEIGHT} px (3.2:1) · Source: {crop.natWidth} ×{" "}
                  {crop.natHeight} px
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploading}
                  onClick={() => setCrop(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploading}
                  onClick={handleUploadOriginal}
                >
                  Upload Original
                </Button>
                <Button
                  type="button"
                  disabled={uploading}
                  onClick={handleCropAndUpload}
                  className="gap-1.5"
                >
                  <Crop className="size-4" />
                  {uploading ? "Uploading..." : "Crop & Upload (1903×595 PNG)"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
