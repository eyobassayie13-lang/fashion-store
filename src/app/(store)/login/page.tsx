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
    <div className="lg:grid lg:min-h-[calc(100svh-7rem)] lg:grid-cols-2">
      <header className="bg-mist px-5 pb-7 pt-5 lg:px-10 lg:pb-10 lg:pt-8">
        <h1 className="display display-xl">Welcome back</h1>
        <p className="mt-4 max-w-md lg:text-lg">Track orders, save addresses and keep your saved items in one place.</p>
      </header>
      <div className="px-5 pt-8 lg:px-16 lg:pt-16">
        <div className="mx-auto max-w-md">
      {sp.changed === "1" && (
        <div className="mb-6">
          <Notice tone="success">Your password was changed. Please sign in again.</Notice>
        </div>
      )}
      <div>
        <LoginForm next={next} />
      </div>
        </div>
      </div>
    </div>
  );
}
