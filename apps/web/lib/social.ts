export const DEFAULT_INSTAGRAM_URL =
  "https://www.instagram.com/aqua_care_shop?fqnt=Zjg5MmJqOGdsOGw4";

export const DEFAULT_FACEBOOK_URL =
  "https://www.facebook.com/share/1EDCEAt3QD/?mibextid=wwXIfr";

/**
 * Returns the configured social link, falling back to AquaCare's profile
 * when unset or left as a bare platform homepage URL (e.g. "https://www.instagram.com/").
 */
export function resolveSocialUrl(raw: string | undefined, fallback: string): string {
  const clean = raw?.trim();
  if (!clean) return fallback;
  try {
    const parsed = new URL(clean);
    const isBareRoot = (parsed.pathname === "/" || parsed.pathname === "") && !parsed.search;
    return isBareRoot ? fallback : clean;
  } catch {
    return clean;
  }
}
