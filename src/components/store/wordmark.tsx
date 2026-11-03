import Link from "next/link";
import Image from "next/image";
import { brand } from "@/config/brand";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center ${className}`} aria-label={`${brand.name} home`}>
      {brand.logoUrl ? (
        <Image src={brand.logoUrl} alt={brand.name} width={140} height={32} priority unoptimized />
      ) : (
        <span className="display whitespace-nowrap text-[1.3rem] leading-none tracking-tight min-[400px]:text-[1.45rem] sm:text-[1.85rem]">{brand.name}</span>
      )}
    </Link>
  );
}
