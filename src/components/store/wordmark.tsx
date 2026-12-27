import Link from "next/link";
import Image from "next/image";
import { brand } from "@/config/brand";

/** The wordmark: the brand name in bold type until there is a logo. */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center ${className}`} aria-label={`${brand.name} home`}>
      {brand.logoUrl ? (
        <Image src={brand.logoUrl} alt={brand.name} width={140} height={32} loading="eager" />
      ) : (
        <span className="display whitespace-nowrap text-2xl lg:text-[1.75rem]">
          {brand.name}
        </span>
      )}
    </Link>
  );
}
