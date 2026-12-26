import Link from "next/link";
import { brand } from "@/config/brand";
import { isDemoMode } from "@/config/demo";
import { formatPhone } from "@/lib/phone";
import { getSettings } from "@/server/settings";
import { NewsletterForm } from "./newsletter-form";

/**
 * Footer (DESIGN_SYSTEM §6): the woven band as the hem of the page, then juniper: service promises driven
 * by real settings, the newsletter presentation, links and contact. Amharic place name alongside English.
 */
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
    <footer className="on-juniper mt-24 lg:mt-32">
      <div className="tibeb" aria-hidden="true" />

      <div className="mx-auto max-w-[100rem] px-5 lg:px-10">
        <ul className="grid gap-x-8 gap-y-6 border-b border-line py-10 sm:grid-cols-2 lg:grid-cols-4">
          {promises.map(([title, text, href]) => (
            <li key={title}>
              <Link href={href} className="group block">
                <span className="block text-[0.875rem] font-medium group-hover:text-accent">{title}</span>
                <span className="mt-0.5 block text-[0.8125rem] text-muted">{text}</span>
              </Link>
            </li>
          ))}
        </ul>

        <div className="grid gap-14 py-16 lg:grid-cols-12 lg:gap-10 lg:py-20">
          <div className="lg:col-span-5">
            <p className="display display-m max-w-md">New pieces, first.</p>
            <p className="mt-3 max-w-sm text-[0.875rem] text-muted">A short letter when a new edit arrives. No daily emails, no countdowns.</p>
            <div className="max-w-md [&_form]:mx-0 [&_form]:mt-6">
              <NewsletterForm />
            </div>
          </div>
          <FooterCol
            className="lg:col-span-2 lg:col-start-7"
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
            className="lg:col-span-2"
            title="Help"
            links={[
              ["Delivery", "/pages/shipping"],
              ["Returns & exchanges", "/pages/returns"],
              ["Track an order", "/account/orders"],
              ["Contact", "/pages/contact"],
            ]}
          />
          <div className="lg:col-span-2">
            <p className="mb-4 text-[0.8125rem] text-muted">Visit</p>
            <ul className="space-y-2.5 text-[0.875rem]">
              <li>
                {brand.contact.address.replace(/,?\s*Ethiopia$/i, "")}
              </li>
              {phone && (
                <li>
                  <a href={`tel:${phone}`} className="hover:text-accent">
                    {formatPhone(phone)}
                  </a>
                </li>
              )}
              {email && (
                <li>
                  <a href={`mailto:${email}`} className="hover:text-accent">
                    {email}
                  </a>
                </li>
              )}
              {socials.map(([name, url]) => (
                <li key={name}>
                  <a href={url} rel="noopener noreferrer" target="_blank" className="capitalize hover:text-accent">
                    {name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-6 border-t border-line py-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p lang="am" className="text-[clamp(1.5rem,1.2rem+1.2vw,2.25rem)] font-semibold leading-tight text-meskel">
              አዲስ አበባ
            </p>
            <p className="wordmark mt-2 text-[clamp(2rem,1.2rem+3vw,3.75rem)]">{brand.name}</p>
            <p className="mt-4 text-[0.9375rem] text-ink-soft">{brand.promise}</p>
          </div>
          <div className="text-[0.75rem] text-muted sm:text-right">
            <ul className="mb-2 flex flex-wrap gap-5 sm:justify-end">
              <li>
                <Link href="/pages/about" className="hover:text-ink">
                  About
                </Link>
              </li>
              <li>
                <Link href="/pages/privacy" className="hover:text-ink">
                  Privacy
                </Link>
              </li>
              <li>
                <Link href="/pages/terms" className="hover:text-ink">
                  Terms
                </Link>
              </li>
              {demo && (
                <li>
                  <Link href="/demo" className="hover:text-ink">
                    About this demo
                  </Link>
                </li>
              )}
            </ul>
            <p>
              © {new Date().getFullYear()} {brand.name}. Prices in Ethiopian birr (ETB).
              {demo && " Demonstration store: concept pieces, sandbox orders only."}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links, className = "" }: { title: string; links: [string, string][]; className?: string }) {
  return (
    <div className={className}>
      <p className="mb-4 text-[0.8125rem] text-muted">{title}</p>
      <ul className="space-y-2.5 text-[0.875rem]">
        {links.map(([label, href]) => (
          <li key={href}>
            <Link href={href} className="hover:text-accent">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
