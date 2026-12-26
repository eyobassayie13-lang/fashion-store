import Link from "next/link";
import Image from "next/image";
import { brand } from "@/config/brand";

/** The wordmark: the brand name in wide, bold Archivo until there is a logo. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center ${className}`} aria-label={`${brand.name} home`}>
      {brand.logoUrl ? (
        <Image src={brand.logoUrl} alt={brand.name} width={140} height={32} loading="eager" />
      ) : (
        <span className="wordmark text-[1.15rem] sm:text-[1.35rem] lg:text-[1.5rem]">
          {brand.name}
        </span>
      )}
    </Link>
  );
}
