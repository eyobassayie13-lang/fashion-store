/**
 * Phone number normalisation.
 * Ethiopian mobile numbers (Ethio telecom 09…, Safaricom 07…) are accepted in the
 * common local forms and stored as E.164 (+2519XXXXXXXX / +2517XXXXXXXX).
 * Other international numbers are accepted when written with a leading "+".
 */
export function normalizePhone(input: string): string | null {
  const raw = input.trim().replace(/[\s\-().]/g, "");
  if (!raw) return null;

  // Ethiopian formats
  let m = raw.match(/^(?:\+?251|0)?([79]\d{8})$/);
  if (m) return `+251${m[1]}`;

  // Ethiopian landlines (e.g. 011 xxx xxxx for Addis Ababa)
  m = raw.match(/^(?:\+?251|0)(1\d{8})$/);
  if (m) return `+251${m[1]}`;

  // Other international numbers (E.164, 8–15 digits)
  m = raw.match(/^\+([1-9]\d{7,14})$/);
  if (m && !m[1].startsWith("251")) return `+${m[1]}`;
  m = raw.match(/^00([1-9]\d{7,14})$/);
  if (m && !m[1].startsWith("251")) return `+${m[1]}`;

  return null;
}

export function formatPhone(e164: string): string {
  const m = e164.match(/^\+251(\d)(\d{2})(\d{3})(\d{3})$/);
  if (m) return `0${m[1]}${m[2]} ${m[3]} ${m[4]}`;
  return e164;
}
