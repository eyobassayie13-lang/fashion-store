import Image from "next/image";
import Link from "next/link";
import { DEPARTMENTS } from "@/config/mixer";
import type { Navigation } from "@/server/catalog";

/** Women, Men and Accessories as three photo tiles, each with its categories underneath. */
export function DepartmentTiles({ nav }: { nav: Navigation }) {
  return (
    <section aria-label="Shop by department" className="grid gap-0.5 sm:grid-cols-3">
      {DEPARTMENTS.filter((d) => nav[d.key].length > 0).map((d) => (
        <div key={d.key}>
          <Link href={d.href} className="group relative block aspect-[4/3] overflow-hidden bg-ink focus-visible:-outline-offset-3 sm:aspect-[3/4]">
            <Image
              src={d.image}
              alt=""
              fill
              sizes="(min-width:640px) 33vw, 134vw"
              className="object-cover object-[50%_25%] transition-transform duration-700 ease-out group-hover:scale-103"
            />
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/65 to-transparent" />
            <h2 className="display display-l absolute bottom-4 left-4 text-white lg:bottom-6 lg:left-6">{d.label}</h2>
          </Link>
          <ul className="flex flex-wrap gap-x-5 px-4 py-3 lg:px-6">
            {nav[d.key].map((c) => (
              <li key={c.slug}>
                <Link href={`${d.href}/${c.slug}`} className="block py-2.5 font-medium text-ink-soft underline-offset-4 hover:text-ink hover:underline">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
