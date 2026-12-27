"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { createSession, destroySession } from "@/lib/auth/session";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/auth/password";
import { mergeAnonymousCart } from "@/server/cart";
import { fieldErrors, loginSchema, registerSchema, type FormState } from "@/lib/validation";
import { normalizePhone } from "@/lib/phone";
import { clientIp, hit } from "@/server/rate-limit";
import { safeRedirectPath } from "@/lib/safe-redirect";

const MAX_FAILED = 8;
const WINDOW_MIN = 15;

function safeNext(value: FormDataEntryValue | null): string {
  // Only same-site relative paths, to prevent open redirects.
  return safeRedirectPath(value);
}

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
  };
  const parsed = registerSchema.safeParse({
    ...values,
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const d = parsed.data;
  const ip = await clientIp();
  if (ip && !(await hit(`register:${ip}`, 10, 60))) {
    return { message: "Too many sign-ups from this connection. Please try again later.", values };
  }

  const clash = await prisma.user.findFirst({
    where: { OR: [{ phone: d.phone }, ...(d.email ? [{ email: d.email }] : [])] },
    select: { phone: true },
  });
  if (clash) {
    return {
      errors: clash.phone === d.phone ? { phone: "An account with this phone number already exists." } : { email: "An account with this email already exists." },
      values,
    };
  }

  const user = await prisma.user.create({
    data: { name: d.name, phone: d.phone, email: d.email, passwordHash: await hashPassword(d.password) },
  });
  await createSession(user.id);
  await mergeAnonymousCart(user.id);
  redirect(safeNext(formData.get("next")));
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { identifier: String(formData.get("identifier") ?? "") };
  const parsed = loginSchema.safeParse({ identifier: formData.get("identifier"), password: formData.get("password") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };

  const raw = parsed.data.identifier;
  const isEmail = raw.includes("@");
  const key = isEmail ? raw.toLowerCase() : (normalizePhone(raw) ?? raw);

  const since = new Date(Date.now() - WINDOW_MIN * 60 * 1000);
  const failures = await prisma.loginAttempt.count({ where: { identifier: key, success: false, createdAt: { gte: since } } });
  if (failures >= MAX_FAILED) {
    return { message: `Too many attempts. Please wait ${WINDOW_MIN} minutes and try again.`, values };
  }

  const user = await prisma.user.findFirst({ where: isEmail ? { email: key } : { phone: key } });
  const valid = await verifyPassword(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  await prisma.loginAttempt.create({ data: { identifier: key, success: !!(user && valid && user.isActive) } });
  if (!user || !valid || !user.isActive) {
    return { message: "The phone/email or password is incorrect.", values };
  }

  await createSession(user.id);
  await mergeAnonymousCart(user.id);
  const next = safeNext(formData.get("next"));
  redirect(user.role === "ADMIN" && next === "/account" ? "/admin" : next);
}

export async function logout(): Promise<void> {
  await destroySession();
  redirect("/");
}
