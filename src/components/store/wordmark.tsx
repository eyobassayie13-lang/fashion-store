import Link from "next/link";
import Image from "next/image";
import { brand } from "@/config/brand";

/** The wordmark: the brand name in widely spaced Newsreader capitals (the only tracked caps in the system). */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center ${className}`} aria-label={`${brand.name} home`}>
      {brand.logoUrl ? (
        <Image src={brand.logoUrl} alt={brand.name} width={140} height={32} loading="eager" />
      ) : (
        <span className="whitespace-nowrap font-[family-name:var(--font-display)] text-[1rem] font-normal uppercase leading-none tracking-[0.26em] min-[400px]:text-[1.1rem] sm:text-[1.3rem] lg:text-[1.45rem]">
          {brand.name}
        </span>
      )}
    </Link>
  );
}
