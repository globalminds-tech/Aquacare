export type TestimonialSection = "reel" | "review_video" | "text";

export function stripTestimonialSectionTag(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.replace(/#(review|reel)$/i, "");
}

/**
 * Classifies a CMS testimonial entry into its homepage display section:
 * - "review_video": uploaded to /review-videos/, tagged #review, or landscape YouTube link
 * - "text": written review without a video target
 * - "reel": Instagram Reels, YouTube Shorts, /reels/ uploads, or #reel-tagged entries
 */
export function classifyTestimonialSection(item: {
  platform: "INSTAGRAM" | "YOUTUBE" | "VIDEO" | "TEXT";
  embedUrl?: string | null;
}): TestimonialSection {
  const url = item.embedUrl || "";
  if (url && (/#review$/i.test(url) || url.includes("/review-videos/"))) {
    return "review_video";
  }
  if (item.platform === "TEXT") return "text";
  if (/#reel$/i.test(url) || url.includes("/reels/")) return "reel";
  if (item.platform === "YOUTUBE") {
    return /shorts\//i.test(url) ? "reel" : "review_video";
  }
  return "reel";
}
