import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { LoginForm } from "@/components/store/auth-forms";
import { Notice } from "@/components/ui/misc";
import { safeRedirectPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

function safe(next: unknown) {
  return safeRedirectPath(next);
}

export default async function Page({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const next = safe(sp.next);
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="mx-auto max-w-md px-4 py-12 lg:py-20">
      <h1 className="display text-center text-4xl">Welcome back</h1>
      <p className="mt-3 text-center text-sm text-muted">Track orders, save addresses and keep your saved items in one place.</p>
      {sp.changed === "1" && (
        <div className="mt-6">
          <Notice tone="success">Your password was changed. Please sign in again.</Notice>
        </div>
      )}
      <div className="mt-10">
        <LoginForm next={next} />
      </div>
    </div>
  );
}
