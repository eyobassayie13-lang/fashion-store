import Link from "next/link";

export default function RootNotFound() {
  return (
    <main className="min-h-dvh bg-slate px-5 py-24 lg:px-10">
      <div>
        <h1 className="display display-xl">Page not found</h1>
        <Link href="/" className="mt-6 inline-block link-quiet text-lg font-semibold">
          Back to the shop
        </Link>
      </div>
    </main>
  );
}
