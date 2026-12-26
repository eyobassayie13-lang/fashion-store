import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { isDemoMode } from "@/config/demo";
import manifest from "../../../../public/demo/asset-manifest.json";

export const metadata: Metadata = { title: "About this demonstration", robots: { index: false } };

/** Explains the demonstration to prospective customers, suppliers and partners. Only exists in demo mode. */
export default function DemoPage() {
  if (!isDemoMode()) notFound();
  const photographers = [...new Map(manifest.map((m) => [m.creatorUrl, m])).values()].sort((a, b) => a.creator.localeCompare(b.creator));

  return (
    <div className="mx-auto max-w-3xl px-5 py-16 lg:py-24">
      <p className="eyebrow text-accent">Demonstration</p>
      <h1 className="display mt-4 text-5xl lg:text-6xl">About this demo</h1>
      <p className="mt-6 text-lg leading-relaxed text-ink-soft">
        This is a working demonstration of the {brand.name} store, shown to prospective customers, suppliers and partners before
        launch. Everything you can click works; nothing you do here results in a real purchase.
      </p>

      <Block title="What is illustrative">
        <li>The products are fictional concept pieces. Their names, descriptions, prices (in ETB), sizes and measurements are examples.</li>
        <li>
          Product and campaign photographs are licensed stock photography used for illustration only. The garments pictured are not for
          sale and are not made or sold by us.
        </li>
        <li>The partners named in the admin area are fictional examples used to demonstrate how partner products are managed.</li>
      </Block>

      <Block title="What works">
        <li>Browsing, search and filters, colour and size selection, size guides, wishlist and accounts.</li>
        <li>The bag and a sandbox checkout, with server-side pricing, delivery fees for Addis Ababa sub-cities and stock reservation.</li>
        <li>
          The admin area: products and variants, inventory, suppliers and their consignment, commission or wholesale agreements, orders,
          returns, refunds and reporting.
        </li>
      </Block>

      <Block title="What never happens in demo mode">
        <li>No payment is taken and real payment providers are switched off.</li>
        <li>Orders are marked as sandbox orders. They are never delivered and never counted as sales, revenue or supplier payouts.</li>
        <li>When demo mode is turned off, the concept pieces disappear from the store and cannot be ordered.</li>
      </Block>

      <section className="mt-14 border-t border-line pt-10">
        <h2 className="display text-3xl">Photography credits</h2>
        <p className="mt-3 text-sm text-muted">
          Photographs from{" "}
          <a href="https://unsplash.com" className="underline underline-offset-4" rel="noopener noreferrer" target="_blank">
            Unsplash
          </a>{" "}
          under the{" "}
          <a href="https://unsplash.com/license" className="underline underline-offset-4" rel="noopener noreferrer" target="_blank">
            Unsplash License
          </a>
          . Credit is not required by the licence, but we are grateful to:
        </p>
        <ul className="mt-5 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {photographers.map((p) => (
            <li key={p.creatorUrl}>
              <a href={p.creatorUrl} rel="noopener noreferrer" target="_blank" className="hover:text-accent">
                {p.creator}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-14">
        <Link href="/" className="caps border-b border-ink pb-1 hover:text-accent">
          Back to the store
        </Link>
      </p>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="display text-3xl">{title}</h2>
      <ul className="mt-4 list-disc space-y-2.5 pl-5 leading-relaxed text-ink-soft marker:text-accent">{children}</ul>
    </section>
  );
}
