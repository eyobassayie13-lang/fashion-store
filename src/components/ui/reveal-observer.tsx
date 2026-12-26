"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Soft section reveals (DESIGN_SYSTEM §7). Elements with [data-reveal] fade up once when they
 * enter the viewport. Progressive: without JavaScript, or with reduced motion, nothing is hidden.
 * Elements already on screen are shown immediately so nothing flashes on load.
 */
export function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-visible)"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-visible");
      else io.observe(el);
    }
    root.dataset.motion = "on";
    return () => io.disconnect();
  }, [pathname]);
  return null;
}
