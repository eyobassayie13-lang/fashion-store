import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { RegisterForm } from "@/components/store/auth-forms";
import { Notice } from "@/components/ui/misc";
import { safeRedirectPath } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

function safe(next: unknown) {
  return safeRedirectPath(next);
}

export default async function Page({ searchParams }: PageProps<"/register">) {
  const sp = await searchParams;
  const next = safe(sp.next);
  if (await getCurrentUser()) redirect(next);
  return (
    <div className="mx-auto max-w-md px-4 py-12 lg:py-20">
      <h1 className="display text-center text-4xl">Create your account</h1>
      <p className="mt-3 text-center text-sm text-muted">Faster checkout, order tracking and your saved items on every device.</p>
      {sp.changed === "1" && (
        <div className="mt-6">
          <Notice tone="success">Your password was changed. Please sign in again.</Notice>
        </div>
      )}
      <div className="mt-10">
        <RegisterForm next={next} />
      </div>
    </div>
  );
}
