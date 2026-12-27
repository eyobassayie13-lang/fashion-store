import Link from "next/link";
import { brand } from "@/config/brand";
import { isDemoMode } from "@/config/demo";
import { formatPhone } from "@/lib/phone";
import { getSettings } from "@/server/settings";
import { NewsletterForm } from "./newsletter-form";

/** Footer: service promises driven by real settings, the newsletter presentation, links and contact. */
export async function Footer() {
  const settings = await getSettings();
  const phone = settings.supportPhone || brand.contact.phone;
  const email = settings.supportEmail || brand.contact.email;
  const socials = Object.entries(brand.social).filter(([, url]) => url);
  const demo = isDemoMode();

  const promises = [
    ["Delivery across Addis Ababa", "Fee and timing shown before you order", "/pages/shipping"],
    settings.cashOnDeliveryEnabled ? ["Pay on delivery", "Cash or mobile money at your door", "/pages/shipping"] : null,
    settings.exchangesEnabled ? [`${settings.returnWindowDays}-day exchanges`, "Requested from your account", "/pages/returns"] : null,
    ["Described honestly", "Materials, care and measurements", "/pages/about"],
  ].filter(Boolean) as [string, string, string][];

  return (
    <footer className="on-ink mt-20 lg:mt-28">
      <ul className="grid gap-x-8 gap-y-5 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
        {promises.map(([title, text, href]) => (
          <li key={title}>
            <Link href={href} className="group block">
              <span className="block text-lg font-semibold group-hover:text-brand">{title}</span>
              <span className="block text-muted-foreground">{text}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid gap-12 px-5 py-12 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:py-16">
        <div className="lg:col-span-5">
          <p className="display display-l">New pieces, first.</p>
          <p className="mb-5 mt-3 max-w-sm text-muted-foreground">A short letter when a new edit arrives. No daily emails, no countdowns.</p>
          <NewsletterForm />
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-6 lg:col-start-7">
          <FooterCol
            title="Shop"
            links={[
              ["Women", "/women"],
              ["Men", "/men"],
              ["Accessories", "/accessories"],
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
              ["Contact", "/pages/contact"],
            ]}
          />
          <div>
            <p className="mb-2 text-muted-foreground">Find us</p>
            <ul className="text-lg font-semibold">
              <li className="py-1.5">{brand.contact.address.replace(/,?\s*Ethiopia$/i, "")}</li>
              {phone && (
                <li>
                  <a href={`tel:${phone}`} className="block py-1.5 hover:text-brand">
                    {formatPhone(phone)}
                  </a>
                </li>
              )}
              {email && (
                <li>
                  <a href={`mailto:${email}`} className="block break-all py-1.5 hover:text-brand">
                    {email}
                  </a>
                </li>
              )}
              {socials.map(([name, url]) => (
                <li key={name}>
                  <a href={url} rel="noopener noreferrer" target="_blank" className="block py-1.5 capitalize hover:text-brand">
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="px-5 pb-10 pt-4 lg:px-10">
        <p className="display display-xl break-words">{brand.name}</p>
        <p className="mt-4 text-lg">{brand.promise}</p>
        <div className="mt-8 flex flex-col gap-3 text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {brand.name}. Prices in Ethiopian birr.
            {demo && " Demonstration store: concept pieces, sandbox orders only."}
          </p>
          <ul className="flex flex-wrap gap-x-5">
            {[["About", "/pages/about"], ["Privacy", "/pages/privacy"], ["Terms", "/pages/terms"], ...(demo ? [["About this demo", "/demo"]] : [])].map(([label, href]) => (
              <li key={href}>
                <Link href={href} className="block py-2 hover:text-ink">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="mb-2 text-muted-foreground">{title}</p>
      <ul className="text-lg font-semibold">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link href={href} className="block py-1.5 hover:text-brand">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
