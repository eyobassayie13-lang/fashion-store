import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth/session";
import { formatPhone } from "@/lib/phone";
import { deleteAddress } from "../../actions/account";
import { AddressEditor } from "@/components/store/address-editor";

export const metadata: Metadata = { title: "Addresses", robots: { index: false } };

export default async function AddressesPage() {
  const user = await requireUser("/account/addresses");
  const [addresses, zones] = await Promise.all([
    prisma.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }),
    prisma.deliveryZone.findMany({ where: { isActive: true }, select: { name: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  const subcities = zones.map((z) => z.name);
  return (
    <div className="space-y-8">
      {addresses.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((a) => (
            <li key={a.id} className="border border-line bg-surface p-5 text-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">
                  {a.label ?? "Address"}
                  {a.isDefault && <span className="ml-2 bg-stone px-1.5 py-0.5 text-[0.65rem] uppercase tracking-wider">Default</span>}
                </p>
              </div>
              <address className="mt-2 space-y-0.5 not-italic text-ink-soft">
                <p>{a.recipient}</p>
                <p>{formatPhone(a.phone)}</p>
                <p>{a.addressLine}</p>
                <p>
                  {a.subcity}, {a.city}
                </p>
              </address>
              <div className="mt-4 flex gap-4">
                <AddressEditor
                  subcities={subcities}
                  address={{ id: a.id, label: a.label, recipient: a.recipient, phone: formatPhone(a.phone), city: a.city, subcity: a.subcity, addressLine: a.addressLine, instructions: a.instructions, isDefault: a.isDefault }}
                />
                <form action={deleteAddress}>
                  <input type="hidden" name="id" value={a.id} />
                  <button type="submit" className="text-xs underline underline-offset-4 hover:text-danger">
                    Delete
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
      {addresses.length === 0 && <p className="text-sm text-muted">You have no saved addresses yet. Save one for faster checkout.</p>}
      <AddressEditor subcities={subcities} />
    </div>
  );
}
