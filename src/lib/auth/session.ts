import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { randomToken, sha256 } from "@/lib/tokens";

export const SESSION_COOKIE = "session";
const SESSION_DAYS = 30;
const ADMIN_SESSION_HOURS = 12;

export type SessionUser = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: "CUSTOMER" | "ADMIN";
};

function cookieOptions(expires: Date) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  };
}

export async function createSession(userId: string): Promise<void> {
  const token = randomToken(32);
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
  // Admin sessions are short-lived; customers stay signed in longer.
  const lifetimeMs = user?.role === "ADMIN" ? ADMIN_SESSION_HOURS * 3600_000 : SESSION_DAYS * 24 * 3600_000;
  const expiresAt = new Date(Date.now() + lifetimeMs);
  const userAgent = (await headers()).get("user-agent")?.slice(0, 250) ?? null;
  await prisma.session.create({ data: { tokenHash: sha256(token), userId, expiresAt, userAgent } });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(expiresAt));
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

/** Returns the signed-in user, or null. Memoised per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { select: { id: true, name: true, phone: true, email: true, role: true, isActive: true } } },
  });
  if (!session || session.expiresAt < new Date() || !session.user.isActive) return null;
  const { isActive: _active, ...user } = session.user;
  return user;
});

export async function requireUser(next = "/account"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/**
 * Use in every admin page AND every admin server action.
 * Non-admins get a 404 so the admin area is not advertised.
 */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") notFound();
  return user;
}
