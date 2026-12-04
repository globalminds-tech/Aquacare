const instagramPermalinkCache = new Map<string, string>();

const INSTAGRAM_SHORTCODE_RE =
  /instagram\.com\/(?:[^/?#]+\/)?(reel|reels|p|tv)\/([A-Za-z0-9_-]+)/i;

/**
 * Normalizes a canonical Instagram post/reel URL or extracts its embed URL.
 * Rejects unresolved `/share/...` URLs so we never embed an invalid path.
 */
export function getInstagramEmbedUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  const match = rawUrl.match(INSTAGRAM_SHORTCODE_RE);
  if (!match) return null;
  const kind = match[1]!.toLowerCase() === "reels" ? "reel" : match[1]!.toLowerCase();
  const shortcode = match[2]!;
  return `https://www.instagram.com/${kind}/${shortcode}/embed/`;
}

/**
 * Resolves Instagram `/share/...` links to canonical `/reel/...` URLs server-side
 * so embeds load directly without triggering frame refusal errors.
 */
export async function resolveInstagramPermalink(
  rawUrl: string | null | undefined
): Promise<string | null> {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (!/instagram\.com\/share\//i.test(trimmed)) {
    return trimmed;
  }

  const cached = instagramPermalinkCache.get(trimmed);
  if (cached) return cached;

  try {
    const res = await fetch(trimmed, {
      redirect: "follow",
      signal: AbortSignal.timeout(3500),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; AquaCareStore/1.0)",
      },
    });
    const match = res.url.match(INSTAGRAM_SHORTCODE_RE);
    if (match) {
      const kind = match[1]!.toLowerCase() === "reels" ? "reel" : match[1]!.toLowerCase();
      const canonical = `https://www.instagram.com/${kind}/${match[2]!}/`;
      instagramPermalinkCache.set(trimmed, canonical);
      return canonical;
    }
  } catch {
    // Keep original URL when offline or rate-limited
  }

  return trimmed;
}
