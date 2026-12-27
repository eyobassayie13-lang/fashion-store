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
      className="max-w-md"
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
          className="h-14 shrink-0 rounded-2xl bg-surface px-4 text-lg sm:min-w-0 sm:flex-1 sm:shrink placeholder:text-muted-foreground"
        />
        <button type="submit" className="h-14 rounded-2xl bg-ink px-7 text-lg font-semibold text-paper hover:bg-ink-soft">
          Subscribe
        </button>
      </div>
      <p role="status" className="mt-3 min-h-6 text-muted-foreground">
        {done ? "Thank you. Newsletter sign-up opens at launch; your address was not saved." : ""}
      </p>
    </form>
  );
}
