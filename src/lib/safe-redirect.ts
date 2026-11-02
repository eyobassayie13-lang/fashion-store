/**
 * Returns `value` only if it is a same-site path, otherwise `fallback`.
 * Rejects protocol-relative URLs ("//evil.com"), the backslash form browsers treat the same
 * way ("/\evil.com"), and whitespace (browsers strip tabs/newlines, so "/\t/evil.com" → "//evil.com").
 */
export function safeRedirectPath(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  if (value.startsWith("//") || /[\\\s]/.test(value)) return fallback;
  return value;
}
