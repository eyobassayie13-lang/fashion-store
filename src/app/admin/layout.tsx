import { DEMO_COPY, isDemoMode } from "@/config/demo";
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { brand } from "@/config/brand";
import { AdminNav } from "@/components/admin/nav";
import { logout } from "@/app/(store)/actions/auth";

export const metadata: Metadata = { title: { default: "Admin", template: `%s · Admin · ${brand.name}` }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-[14rem_1fr]">
      <aside className="border-b border-line bg-ink text-paper lg:sticky lg:top-0 lg:h-screen lg:border-0">
        <div className="flex items-center justify-between px-5 py-4 lg:block">
          <Link href="/admin" className="block text-sm font-semibold tracking-wide">
            {brand.name} <span className="font-normal text-paper/60">Admin</span>
          </Link>
          <Link href="/" className="text-xs text-paper/60 hover:text-paper lg:mt-1 lg:block">
            View store ↗
          </Link>
        </div>
        <AdminNav />
        <div className="hidden px-5 py-4 text-xs text-paper/60 lg:absolute lg:bottom-0 lg:block">
          <p>{admin.name}</p>
          <form action={logout}>
            <button type="submit" className="mt-1 underline hover:text-paper">
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-4 py-6 lg:px-8 lg:py-8">
        {isDemoMode() && (
          <p role="note" className="mb-6 border-l-2 border-accent bg-accent-soft/60 px-4 py-2.5 text-sm text-ink-soft">
            {DEMO_COPY.admin}
          </p>
        )}
        {children}
      </main>
    </div>
  );
}
