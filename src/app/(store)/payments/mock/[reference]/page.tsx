import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { mockProvider } from "@/server/payments/mock";
import { formatETB } from "@/lib/format";

export const metadata: Metadata = { title: "Test payment", robots: { index: false } };

/**
 * Stand-in for a hosted payment page, used only in development and automated tests.
 * It records the result in its own session table, like an external gateway would; the
 * store then verifies that record server-side. It never touches orders directly.
 */
export default async function MockPaymentPage({ params }: PageProps<"/payments/mock/[reference]">) {
  if (!mockProvider.isEnabled()) notFound();
  const { reference } = await params;
  const session = await prisma.mockPaymentSession.findUnique({ where: { reference } });
  if (!session) notFound();

  async function decide(formData: FormData) {
    "use server";
    if (!mockProvider.isEnabled()) notFound();
    const result = formData.get("result") === "success" ? "success" : "failed";
    await prisma.mockPaymentSession.updateMany({ where: { reference, status: "pending" }, data: { status: result } });
    redirect(`/checkout/return?reference=${encodeURIComponent(reference)}`);
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="border-2 border-dashed border-warning bg-surface p-8">
        <p className="eyebrow text-warning">Development only</p>
        <h1 className="display mt-3 text-3xl">Test payment</h1>
        <p className="mt-3 text-sm text-ink-soft">
          This page simulates an external payment provider. No money moves and no card details are collected.
        </p>
        <dl className="mt-6 space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Reference</dt>
            <dd className="font-mono">{session.reference}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Amount</dt>
            <dd className="font-semibold">{formatETB(session.amountCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Status</dt>
            <dd>{session.status}</dd>
          </div>
        </dl>
        {session.status === "pending" ? (
          <form action={decide} className="mt-8 grid gap-2">
            <button name="result" value="success" className="h-12 bg-ink text-xs font-semibold uppercase tracking-wider text-paper">
              Simulate successful payment
            </button>
            <button name="result" value="failed" className="h-12 border border-ink text-xs font-semibold uppercase tracking-wider">
              Simulate failed payment
            </button>
          </form>
        ) : (
          <a href={`/checkout/return?reference=${encodeURIComponent(reference)}`} className="mt-8 block text-sm underline">
            Return to the shop
          </a>
        )}
      </div>
    </div>
  );
}
