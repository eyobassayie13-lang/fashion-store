import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { formatPhone } from "@/lib/phone";
import { PasswordForm, ProfileForm } from "@/components/store/account-forms";

export const metadata: Metadata = { title: "My account", robots: { index: false } };

export default async function AccountPage() {
  const user = await requireUser("/account");
  return (
    <div className="grid gap-12 xl:grid-cols-2">
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider">Profile</h2>
        <div className="mt-5">
          <ProfileForm name={user.name} email={user.email ?? ""} phone={formatPhone(user.phone)} />
        </div>
      </section>
      <section>
        <h2 className="text-xs font-semibold uppercase tracking-wider">Password</h2>
        <div className="mt-5">
          <PasswordForm />
        </div>
      </section>
    </div>
  );
}
