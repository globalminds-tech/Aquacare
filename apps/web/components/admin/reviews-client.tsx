"use client";

import * as React from "react";
import { Check, Plus, Star, Trash2, Video, X } from "lucide-react";
import { Button } from "@aquacare/ui/components/ui/button";
import { Badge } from "@aquacare/ui/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@aquacare/ui/components/ui/card";
import { Input } from "@aquacare/ui/components/ui/input";
import { Textarea } from "@aquacare/ui/components/ui/textarea";
import {
  classifyTestimonialSection,
  stripTestimonialSectionTag,
} from "@aquacare/ui/lib/testimonials";
import { ImageUploader } from "@/components/admin/image-uploader";

type ReviewRow = {
  id: string;
  authorName: string;
  rating: number;
  title: string | null;
  comment: string;
  isVerifiedPurchase: boolean;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
  product: { name: string; sku: string };
};

type ReviewVideoRow = {
  id: string;
  platform: "INSTAGRAM" | "YOUTUBE" | "VIDEO" | "TEXT";
  embedUrl: string | null;
  authorName: string;
  authorRole: string | null;
  quote: string | null;
};

export function ReviewsModerationClient({
  initialReviews,
  initialReviewVideos = [],
}: {
  initialReviews: ReviewRow[];
  initialReviewVideos?: ReviewVideoRow[];
}) {
  const [reviews, setReviews] = React.useState(initialReviews);
  const [reviewVideos, setReviewVideos] = React.useState(initialReviewVideos);
  const [videoUrl, setVideoUrl] = React.useState("");
  const [authorName, setAuthorName] = React.useState("");
  const [authorRole, setAuthorRole] = React.useState("");
  const [quote, setQuote] = React.useState("");
  const [videoSaving, setVideoSaving] = React.useState(false);
  const [videoError, setVideoError] = React.useState<string | null>(null);

  async function moderate(id: string, status: "APPROVED" | "REJECTED") {
    const res = await fetch("/api/reviews", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      setReviews((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    }
  }

  async function refreshReviewVideos() {
    const res = await fetch("/api/cms");
    if (!res.ok) return;
    const data = await res.json();
    if (Array.isArray(data.testimonials)) {
      setReviewVideos(
        (data.testimonials as ReviewVideoRow[]).filter(
          (t) => classifyTestimonialSection(t) === "review_video"
        )
      );
    }
  }

  async function addReviewVideo(e: React.FormEvent) {
    e.preventDefault();
    setVideoError(null);
    if (!videoUrl.trim()) {
      setVideoError("Please upload a video or paste a video URL.");
      return;
    }
    setVideoSaving(true);
    try {
      const res = await fetch("/api/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "testimonial",
          targetSection: "review_video",
          embedUrl: videoUrl.trim(),
          authorName: authorName.trim() || null,
          authorRole: authorRole.trim() || null,
          quote: quote.trim() || null,
          thumbnailUrl: null,
          sortOrder: reviewVideos.length + 1,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setVideoError(data?.error || "Failed to upload review video");
        return;
      }
      setVideoUrl("");
      setAuthorName("");
      setAuthorRole("");
      setQuote("");
      await refreshReviewVideos();
    } finally {
      setVideoSaving(false);
    }
  }

  async function deleteReviewVideo(id: string) {
    const res = await fetch(`/api/cms?section=testimonial&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setReviewVideos((prev) => prev.filter((v) => v.id !== id));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Reviews &amp; Review Videos</h1>
        <p className="text-sm text-muted-foreground">
          Upload customer review videos for the homepage Review Videos section, and moderate product reviews.
        </p>
      </div>

      {/* Upload Homepage Review Videos directly from Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Video className="size-4 text-primary" />
              Upload Homepage Review Video
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={addReviewVideo} className="space-y-3">
              <ImageUploader
                value={videoUrl}
                onChange={setVideoUrl}
                folder="review-videos"
                mediaType="video"
                buttonLabel="Upload Video"
                placeholder="Upload MP4/WebM review video or paste YouTube URL"
              />
              <div className="grid grid-cols-2 gap-2">
                <Input
                  placeholder="Customer Name (optional)"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                />
                <Input
                  placeholder="City / Purifier Owned"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                />
              </div>
              <Textarea
                placeholder="Customer review note / quote..."
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
              />
              {videoError && <p className="text-xs text-destructive">{videoError}</p>}
              <Button type="submit" disabled={videoSaving} className="gap-1">
                <Plus className="size-4" />
                {videoSaving ? "Publishing..." : "Publish to Homepage Review Videos"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Homepage Review Videos ({reviewVideos.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {reviewVideos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No review videos uploaded yet. Upload a video on the left to display it in the Review Videos section on the homepage.
              </p>
            ) : (
              reviewVideos.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Badge variant="aqua">{v.platform}</Badge>
                      <span className="font-semibold truncate">{v.authorName}</span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-1">
                      {stripTestimonialSectionTag(v.embedUrl) || v.quote}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon-xs" onClick={() => deleteReviewVideo(v.id)}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Product Reviews Moderation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Product Reviews Moderation</CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-sm">{r.authorName}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-500 text-xs font-bold">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" />
                    {r.rating}/5
                  </span>
                  {r.isVerifiedPurchase && <Badge variant="success">Verified Purchase</Badge>}
                  <Badge variant={r.status === "APPROVED" ? "aqua" : r.status === "REJECTED" ? "destructive" : "warning"}>
                    {r.status}
                  </Badge>
                </div>
                <p className="text-xs font-medium text-primary">{r.product.name} ({r.product.sku})</p>
                {r.title && <p className="text-sm font-semibold">{r.title}</p>}
                <p className="text-sm text-muted-foreground">{r.comment}</p>
              </div>

              <div className="flex gap-2 shrink-0">
                <Button size="sm" variant="outline" onClick={() => moderate(r.id, "APPROVED")} className="gap-1 text-success">
                  <Check className="size-4" /> Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => moderate(r.id, "REJECTED")} className="gap-1 text-destructive">
                  <X className="size-4" /> Reject
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
