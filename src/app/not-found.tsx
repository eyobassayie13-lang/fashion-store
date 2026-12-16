import Link from "next/link";

export default function RootNotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <h1 className="display text-4xl">Page not found</h1>
        <Link href="/" className="mt-6 inline-block text-sm underline underline-offset-4">
          Back to the shop
        </Link>
      </div>
    </main>
  );
}
