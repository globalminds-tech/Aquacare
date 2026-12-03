export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const EMAIL_HTML_PATTERN = "[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}";
export const EMAIL_VALIDATION_MESSAGE = "Please enter a valid email address";

export const PHONE_CHARS_REGEX = /^\+?[\d\s()-]+$/;
export const PHONE_HTML_PATTERN = "\\+?[0-9][0-9\\s()-]{8,19}";
export const PHONE_VALIDATION_MESSAGE =
  "Please enter a valid 10 to 15 digit phone number";

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.length <= 254 && EMAIL_REGEX.test(trimmed);
}

export function isValidPhone(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || !PHONE_CHARS_REGEX.test(trimmed)) return false;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return false;
  if (/^0+$/.test(digits)) return false;
  return true;
}
