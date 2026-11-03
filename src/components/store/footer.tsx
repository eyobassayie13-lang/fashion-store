import Link from "next/link";
import { brand } from "@/config/brand";
import { formatPhone } from "@/lib/phone";
import { getSettings } from "@/server/settings";

export async function Footer() {
  const settings = await getSettings();
  const phone = settings.supportPhone || brand.contact.phone;
  const email = settings.supportEmail || brand.contact.email;
  const socials = Object.entries(brand.social).filter(([, url]) => url);

  return (
    <footer className="mt-24 bg-ink text-paper">
      <div className="mx-auto grid max-w-screen-2xl gap-12 px-4 py-16 sm:grid-cols-2 lg:grid-cols-5 lg:px-8">
        <div className="lg:col-span-2">
          <p className="display text-3xl">{brand.name}</p>
          <p className="mt-3 max-w-sm text-sm text-paper/70">{brand.promise}</p>
        </div>
        <FooterCol
          title="Shop"
          links={[
            ["Women", "/women"],
            ["Men", "/men"],
            ["New in", "/new"],
            ["Collections", "/collections"],
          ]}
        />
        <FooterCol
          title="Help"
          links={[
            ["Delivery", "/pages/shipping"],
            ["Returns & exchanges", "/pages/returns"],
            ["Track an order", "/account/orders"],
            ["Contact us", "/pages/contact"],
          ]}
        />
        <div>
          <p className="eyebrow mb-4 text-paper/60">Contact</p>
          <ul className="space-y-2 text-sm text-paper/85">
            {phone && (
              <li>
                <a href={`tel:${phone}`} className="hover:underline">
                  {formatPhone(phone)}
                </a>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`} className="hover:underline">
                  {email}
                </a>
              </li>
            )}
            <li>{brand.contact.address}</li>
          </ul>
          {socials.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-4 text-sm">
              {socials.map(([name, url]) => (
                <li key={name}>
                  <a href={url} rel="noopener noreferrer" target="_blank" className="capitalize hover:underline">
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="border-t border-paper/15">
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-3 px-4 py-6 text-xs text-paper/60 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <p>
            © {new Date().getFullYear()} {brand.name}. Prices in Ethiopian Birr (ETB).
          </p>
          <ul className="flex flex-wrap gap-5">
            <li>
              <Link href="/pages/about" className="hover:underline">
                About
              </Link>
            </li>
            <li>
              <Link href="/pages/privacy" className="hover:underline">
                Privacy
              </Link>
            </li>
            <li>
              <Link href="/pages/terms" className="hover:underline">
                Terms
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="eyebrow mb-4 text-paper/60">{title}</p>
      <ul className="space-y-2 text-sm text-paper/85">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link href={href} className="hover:underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
