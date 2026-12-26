import { requireUser } from "@/lib/auth/session";
import { logout } from "../actions/auth";
import { AccountNav } from "@/components/store/account-nav";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/account");
  return (
    <div className="mx-auto max-w-screen-xl px-5 pt-8 lg:px-10">
      <p className="eyebrow text-muted">My account</p>
      <h1 className="display mt-2 text-4xl">Hello, {user.name.split(" ")[0]}</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[13rem_1fr] lg:gap-14">
        <nav aria-label="Account" className="-mx-4 overflow-x-auto border-b border-line px-4 lg:mx-0 lg:border-0 lg:px-0">
          <AccountNav />
          <form action={logout} className="hidden lg:block">
            <button type="submit" className="mt-6 text-sm text-muted underline underline-offset-4 hover:text-ink">
              Sign out
            </button>
          </form>
        </nav>
        <div>{children}</div>
      </div>
      <form action={logout} className="mt-12 lg:hidden">
        <button type="submit" className="text-sm text-muted underline underline-offset-4">
          Sign out
        </button>
      </form>
    </div>
  );
}
