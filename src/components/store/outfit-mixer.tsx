"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/kit/sheet";
import { Button } from "@/components/ui/button";
import { NextIcon, PrevIcon, ShuffleIcon } from "@/components/ui/icons";
import { Price } from "@/components/ui/misc";
import { mixableGenders, rowsFor, type MixerGender } from "@/config/mixer";
import { formatBirr } from "@/lib/format";
import type { MixerRow } from "@/server/catalog";
import { OutfitPicker, type Choices } from "./outfit-picker";

gsap.registerPlugin(useGSAP);

const STRIP = {
  top: { color: "bg-mist", area: "inset-x-0 bottom-0 top-3 lg:top-6", img: "items-start" },
  bottom: { color: "bg-fog", area: "inset-0", img: "items-start" },
  finish: { color: "bg-slate", area: "inset-0", img: "items-end" },
} as const;

/**
 * The homepage: a Women or Men switch, three strips that swipe on their own (tops, bottoms, extras) and one total.
 * Swiping is native scroll-snap, so it follows the finger and can always be interrupted.
 */
export function OutfitMixer({ rows: all }: { rows: MixerRow[] }) {
  const genders = mixableGenders(all);
  const [gender, setGender] = useState<MixerGender>(genders[0]?.key ?? "WOMEN");
  const rows = rowsFor(all, gender);
  const root = useRef<HTMLElement>(null);
  const tracks = useRef<(HTMLUListElement | null)[]>([]);
  const [index, setIndex] = useState(() => rows.map(() => 0));
  const [choices, setChoices] = useState<Choices>({});
  const [sizing, setSizing] = useState(false);
  const pieces = rows.map((r, i) => r.pieces[index[i]] ?? r.pieces[0]);
  const total = pieces.reduce((n, p) => n + p.priceCents, 0);

  // The piece nearest the middle of a strip is the chosen one.
  useEffect(() => {
    const observers = tracks.current.map((track, row) => {
      if (!track) return null;
      const io = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (!e.isIntersecting) continue;
            const at = Number((e.target as HTMLElement).dataset.at);
            setIndex((prev) => (prev[row] === at ? prev : prev.map((v, r) => (r === row ? at : v))));
          }
        },
        { root: track, rootMargin: "0px -49% 0px -49%" },
      );
      for (const li of track.children) io.observe(li);
      return io;
    });
    return () => observers.forEach((io) => io?.disconnect());
  }, [gender]);

  /** Switching department starts a fresh outfit, so women's and men's pieces never mix. */
  function choose(g: MixerGender) {
    if (g === gender) return;
    setGender(g);
    setIndex(all.map(() => 0));
  }

  function go(row: number, to: number) {
    const track = tracks.current[row];
    const count = rows[row].pieces.length;
    const li = track?.children[(to + count) % count] as HTMLElement | undefined;
    if (!track || !li) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollTo({ left: li.offsetLeft - (track.clientWidth - li.clientWidth) / 2, behavior: calm ? "auto" : "smooth" });
  }

  /** A random outfit from the chosen department. */
  function shuffle() {
    rows.forEach((r, row) => {
      const others = r.pieces.map((_, at) => at).filter((at) => at !== index[row]);
      if (others.length) go(row, others[Math.floor(Math.random() * others.length)]);
    });
  }

  // One entrance: the strips slide into line from opposite sides, like pages of a split book.
  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-strip-inner]", { xPercent: (i: number) => (i % 2 ? 22 : -22), duration: 1.1, ease: "expo.out", stagger: 0.07 });
      });
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      id="mixer"
      aria-labelledby="mixer-title"
      className={`relative grid h-[calc(100svh-6rem)] min-h-[35rem] scroll-mt-24 overflow-hidden lg:h-[calc(100svh-7rem)] lg:min-h-[42rem] lg:grid-cols-[minmax(0,1fr)_28rem] lg:grid-rows-[minmax(0,1.9fr)_minmax(0,1.35fr)_minmax(0,1fr)] ${
        genders.length > 1 ? "grid-rows-[auto_minmax(0,1.9fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto]" : "grid-rows-[minmax(0,1.9fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto]"
      }`}
    >
      {genders.length > 1 && (
        <fieldset className="flex bg-surface p-1 lg:absolute lg:left-5 lg:top-5 lg:z-20 lg:rounded-2xl">
          <legend className="sr-only">Build an outfit for</legend>
          {genders.map((g) => (
            <label
              key={g.key}
              className="grid h-11 flex-1 cursor-pointer lg:flex-none place-items-center rounded-xl px-5 font-semibold transition-colors duration-200 has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand"
            >
              <input type="radio" name="mixer-gender" className="sr-only" checked={gender === g.key} onChange={() => choose(g.key)} />
              {g.label}
            </label>
          ))}
        </fieldset>
      )}

      {rows.map((r, row) => {
        const look = STRIP[r.key];
        const active = pieces[row];
        const many = r.pieces.length > 1;
        return (
          <div key={r.key} role="group" aria-label={r.label} className={`relative overflow-hidden lg:col-start-1 ${look.color}`}>
            <div data-strip-inner className="h-full">
              <ul
                key={gender}
                ref={(el) => {
                  tracks.current[row] = el;
                }}
                className="rail rail-center relative flex h-full overflow-x-auto px-[14%] lg:px-[31%]"
              >
                {r.pieces.map((p, at) => (
                  <li
                    key={p.id}
                    data-at={at}
                    aria-hidden={at !== index[row]}
                    className={`relative h-full w-full shrink-0 transition-opacity duration-300 ${at === index[row] ? "" : "opacity-45"}`}
                  >
                    <div className={`absolute flex justify-center ${p.cutout.flush ? "inset-0" : look.area} ${look.img}`}>
                      <Image
                        src={p.cutout.src}
                        alt={p.images[0]?.alt || p.name}
                        width={p.cutout.width}
                        height={p.cutout.height}
                        loading={at < 2 ? "eager" : "lazy"}
                        fetchPriority={at === 0 && row === 0 ? "high" : "auto"}
                        sizes="(min-width:1024px) 32rem, 24rem"
                        draggable={false}
                        style={{ height: `${p.cutout.scale * 100}%` }}
                        className="w-auto max-w-none select-none"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            {many && (
              <>
                <ArrowButton side="left" label={`Previous: ${r.label.toLowerCase()}`} onClick={() => go(row, index[row] - 1)} high={r.key === "finish"} />
                <ArrowButton side="right" label={`Next: ${r.label.toLowerCase()}`} onClick={() => go(row, index[row] + 1)} high={r.key === "finish"} />
              </>
            )}
            <Link
              href={`/products/${active.slug}`}
              className="absolute bottom-3 left-3 z-10 max-w-[78%] rounded-xl bg-surface px-3 py-2 font-semibold leading-tight hover:text-brand lg:bottom-5 lg:left-5 lg:text-lg"
            >
              <span className="block">{active.name}</span>
              <Price cents={active.priceCents} className="block" />
            </Link>
          </div>
        );
      })}

      {/* Phones: total and one button. Sizes open in a sheet. */}
      <div className="on-ink z-10 flex items-center justify-between gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 lg:hidden">
        <div className="min-w-0">
          <Total cents={total} className="display text-[clamp(1.5rem,8vw,2rem)]" />
          <p className="mt-1 text-[0.9375rem] text-muted-foreground">Your outfit, {pieces.length} pieces</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <ShuffleButton onClick={shuffle} />
          <Button size="lg" onClick={() => setSizing(true)}>
            Add all
          </Button>
        </div>
      </div>

      {/* Computers: the same outfit as a list, sizes included */}
      <div className="hidden min-h-0 flex-col bg-surface lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:flex">
        <div className="flex items-start justify-between gap-4 px-5 pb-3 pt-7">
          <p className="display display-l">
            Build your
            <br />
            outfit
          </p>
          <span className="on-ink rounded-2xl">
            <ShuffleButton onClick={shuffle} />
          </span>
        </div>
        <OutfitPicker pieces={pieces} choices={choices} onChoices={setChoices} />
      </div>
      <h1 id="mixer-title" className="sr-only">
        Build your outfit
      </h1>

      <Sheet open={sizing} onOpenChange={setSizing}>
        <SheetContent side="bottom">
          <div className="flex h-[4.25rem] shrink-0 items-center px-5 pr-16">
            <SheetTitle>Choose your sizes</SheetTitle>
          </div>
          <OutfitPicker pieces={pieces} choices={choices} onChoices={setChoices} onAdded={() => setSizing(false)} />
        </SheetContent>
      </Sheet>
    </section>
  );
}

function ArrowButton({ side, label, onClick, high }: { side: "left" | "right"; label: string; onClick: () => void; high: boolean }) {
  const Icon = side === "left" ? PrevIcon : NextIcon;
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`absolute z-10 grid size-11 place-items-center rounded-full bg-surface transition-[scale] duration-200 hover:scale-108 active:scale-94 lg:size-13 ${
        high ? "top-3 lg:top-4" : "top-1/2 -translate-y-1/2"
      } ${side === "left" ? "left-3 lg:left-5 max-lg:[@media(max-height:45rem)]:hidden" : "right-3 lg:right-5"}`}
    >
      <Icon size={24} strokeWidth={2.5} aria-hidden="true" />
    </button>
  );
}

function ShuffleButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Shuffle the outfit" className="grid size-14 place-items-center rounded-2xl bg-brand-soft transition-[scale] duration-200 active:scale-94">
      <ShuffleIcon size={22} aria-hidden="true" />
    </button>
  );
}

/** The total counts to its new value when a piece changes. Screen readers get the final figure only. */
function Total({ cents, className }: { cents: number; className: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef(cents);
  const [initial] = useState(cents);
  useGSAP(
    () => {
      const node = el.current;
      if (!node || shown.current === cents) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        shown.current = cents;
        node.textContent = formatBirr(cents);
        return;
      }
      const state = { v: shown.current };
      gsap.to(state, {
        v: cents,
        duration: 0.45,
        ease: "power3.out",
        onUpdate: () => {
          shown.current = Math.round(state.v / 10_000) * 10_000;
          node.textContent = formatBirr(shown.current);
        },
        onComplete: () => {
          shown.current = cents;
          node.textContent = formatBirr(cents);
        },
      });
    },
    { dependencies: [cents] },
  );
  return (
    <p className={`whitespace-nowrap tabular-nums ${className}`}>
      <span ref={el} aria-hidden="true">
        {formatBirr(initial)}
      </span>
      <span className="sr-only" aria-live="polite">
        {formatBirr(cents)}
      </span>
    </p>
  );
}
