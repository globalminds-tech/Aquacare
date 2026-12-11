"use client";

import * as React from "react";
import { UploadCloud } from "lucide-react";
import { Input } from "@aquacare/ui/components/ui/input";
import { Button } from "@aquacare/ui/components/ui/button";
import { compressImageForUpload } from "@aquacare/ui/lib/image-compress";

export function ImageUploader({
  value,
  onChange,
  folder = "uploads",
  placeholder = "https://... or upload to Cloudflare R2",
  mediaType = "image",
  buttonLabel = "Upload",
  maxSizeMb,
}: {
  value: string;
  onChange: (url: string) => void;
  folder?: string;
  placeholder?: string;
  mediaType?: "image" | "video" | "any";
  buttonLabel?: string;
  maxSizeMb?: number;
}) {
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const acceptAttr =
    mediaType === "video"
      ? "video/mp4,video/webm,video/quicktime"
      : mediaType === "any"
        ? "image/*,video/mp4,video/webm,video/quicktime"
        : "image/*";

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    setError(null);
    setUploading(true);
    try {
      const file = await compressImageForUpload(rawFile, folder);
      if (maxSizeMb && file.size > maxSizeMb * 1024 * 1024) {
        setError(`File exceeds ${maxSizeMb}MB limit`);
        return;
      }
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      fd.append("mediaType", mediaType);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
      } else {
        onChange(data.url);
      }
    } catch {
      setError("Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        <input
          ref={inputRef}
          type="file"
          accept={acceptAttr}
          className="hidden"
          onChange={handleFile}
        />
        <Button
          type="button"
          variant="outline"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="shrink-0 gap-1.5"
        >
          <UploadCloud className="size-4" />
          {uploading ? "Uploading..." : buttonLabel}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
