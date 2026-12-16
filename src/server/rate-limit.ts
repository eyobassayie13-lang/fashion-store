import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/db";

/**
 * The client IP, only when the app runs behind a proxy we trust to set X-Forwarded-For
 * (set TRUST_PROXY=true). Without it the header could be forged, so IP limits are skipped.
 */
export async function clientIp(): Promise<string | null> {
  if (process.env.TRUST_PROXY !== "true") return null;
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim();
  return ip ? ip.slice(0, 64) : null;
}

/**
 * Simple fixed-window limiter stored in the database (no extra infrastructure).
 * Returns false when `key` has already been used `max` times within the window.
 */
export async function hit(key: string, max: number, windowMinutes: number): Promise<boolean> {
  const since = new Date(Date.now() - windowMinutes * 60_000);
  const used = await prisma.loginAttempt.count({ where: { identifier: key, createdAt: { gte: since } } });
  if (used >= max) return false;
  await prisma.loginAttempt.create({ data: { identifier: key, success: true } });
  return true;
}
