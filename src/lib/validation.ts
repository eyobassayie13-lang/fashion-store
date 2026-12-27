import { z } from "zod";
import { normalizePhone } from "@/lib/phone";

const trimmed = (max: number) => z.string().trim().max(max);

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Enter a phone number.")
  .transform((v, ctx) => {
    const n = normalizePhone(v);
    if (!n) {
      ctx.addIssue({ code: "custom", message: "Enter a valid phone number, e.g. 0911 234 567." });
      return z.NEVER;
    }
    return n;
  });

export const optionalEmail = z
  .string()
  .trim()
  .max(200)
  .transform((v) => (v === "" ? null : v.toLowerCase()))
  .pipe(z.email("Enter a valid email address.").nullable());

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(200, "Password is too long.");

export const registerSchema = z
  .object({
    name: trimmed(120).min(2, "Enter your name."),
    phone: phoneSchema,
    email: optionalEmail,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const loginSchema = z.object({
  identifier: trimmed(200).min(1, "Enter your phone number or email."),
  password: z.string().min(1, "Enter your password.").max(200),
});

export const checkoutSchema = z.object({
  idempotencyKey: z.string().min(16).max(100),
  customerName: trimmed(120).min(2, "Enter the recipient's name."),
  phone: phoneSchema,
  email: optionalEmail,
  deliveryZoneId: z.string().min(1, "Choose your delivery area."),
  addressLine: trimmed(300).min(5, "Enter a detailed address or landmark."),
  deliveryInstructions: trimmed(500).optional().transform((v) => v || null),
  customerNotes: trimmed(500).optional().transform((v) => v || null),
  paymentMethod: z.enum(["CASH_ON_DELIVERY", "MOCK", "CHAPA", "ARIFPAY"]),
  saveAddress: z.boolean().optional(),
  // What the customer saw on the checkout page. Only compared, never used for pricing.
  expectedSubtotalCents: z.coerce.number().int().nonnegative().optional(),
});
export type CheckoutInput = z.infer<typeof checkoutSchema>;

export const addressSchema = z.object({
  label: trimmed(40).optional().transform((v) => v || null),
  recipient: trimmed(120).min(2, "Enter the recipient's name."),
  phone: phoneSchema,
  city: trimmed(80).min(2, "Enter the city."),
  subcity: trimmed(80).min(2, "Enter the sub-city or area."),
  addressLine: trimmed(300).min(5, "Enter a detailed address or landmark."),
  instructions: trimmed(500).optional().transform((v) => v || null),
  isDefault: z.boolean().optional(),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.coerce.number().int().min(1, "Choose a rating.").max(5),
  title: trimmed(120).optional().transform((v) => v || null),
  body: trimmed(2000).min(10, "Write at least 10 characters."),
  sizeWorn: trimmed(20).optional().transform((v) => v || null),
});

export const returnRequestSchema = z.object({
  orderItemId: z.string().min(1),
  type: z.enum(["RETURN", "EXCHANGE"]),
  quantity: z.coerce.number().int().min(1),
  reason: trimmed(1000).min(5, "Tell us why you are returning this item."),
  exchangeSize: trimmed(20).optional().transform((v) => v || null),
  exchangeColor: trimmed(40).optional().transform((v) => v || null),
});

/** FormData → plain object, turning "on" checkboxes into booleans for known keys. */
export function formToObject(fd: FormData, booleans: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) {
    if (typeof v === "string") out[k] = v;
  }
  for (const b of booleans) out[b] = fd.get(b) === "on" || fd.get(b) === "true";
  return out;
}

export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export type FormState = {
  ok?: boolean;
  message?: string;
  errors?: Record<string, string>;
  values?: Record<string, string>;
};
