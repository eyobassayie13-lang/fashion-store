import { timingSafeEqual } from "node:crypto";
import { expireUnpaidOrders } from "@/server/orders/service";

/**
 * Cancels unpaid online orders past the configured timeout and releases their stock.
 * Call from a scheduler every few minutes:  Authorization: Bearer $CRON_SECRET
 * Disabled (404) unless CRON_SECRET is set.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response("Not found", { status: 404 });
  const given = Buffer.from(request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "");
  const expected = Buffer.from(secret);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const cancelled = await expireUnpaidOrders();
  return Response.json({ ok: true, cancelled });
}
