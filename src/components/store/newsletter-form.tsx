"use client";

import { useState } from "react";

/**
 * Newsletter presentation. There is no mailing list yet, so nothing is sent or stored:
 * submitting only shows an honest message. Connect a provider before enabling real sign-ups.
 */
export function NewsletterForm() {
  const [done, setDone] = useState(false);
  return (
    <form
      className="mx-auto mt-9 max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        setDone(true);
      }}
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          required
          autoComplete="email"
          placeholder="Your email address"
          className="h-12 flex-1 border-b border-ink/40 bg-transparent px-1 text-sm placeholder:text-muted focus:border-ink focus:outline-none"
        />
        <button type="submit" className="caps h-12 bg-ink px-7 text-[0.68rem] text-paper hover:bg-ink-soft">
          Subscribe
        </button>
      </div>
      <p role="status" className="mt-4 min-h-5 text-xs text-muted">
        {done ? "Thank you. Newsletter sign-up opens at launch; your address was not saved." : ""}
      </p>
    </form>
  );
}
