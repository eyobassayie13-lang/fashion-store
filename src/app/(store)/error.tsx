"use client";

import { useEffect } from "react";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="display text-3xl">Something went wrong</h1>
      <p className="mt-4 text-sm text-muted">Please try again. If it keeps happening, contact us and we will help.</p>
      <button type="button" onClick={reset} className="mt-8 h-11 bg-ink px-6 text-xs font-semibold uppercase tracking-wider text-paper">
        Try again
      </button>
    </div>
  );
}
