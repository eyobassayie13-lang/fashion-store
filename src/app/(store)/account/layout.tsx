import { requireUser } from "@/lib/auth/session";
import { logout } from "../actions/auth";
import { AccountNav } from "@/components/store/account-nav";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/account");
  return (
    <div>
      <header className="bg-mist">
        <div className="px-5 pb-6 pt-5 lg:px-10 lg:pb-9 lg:pt-8">
          <h1 className="display display-xl">Hello, {user.name.split(" ")[0]}</h1>
        </div>
        <nav aria-label="Account">
          <AccountNav />
        </nav>
      </header>
      <div className="px-5 pt-8 lg:px-10 lg:pt-12">{children}</div>
      <form action={logout} className="mt-10 px-5 lg:px-10">
        <button type="submit" className="link-quiet py-2 font-semibold">
          Sign out
        </button>
      </form>
    </div>
  );
}
