"use client";

import { useEffect } from "react";

export default function StoreError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="bg-slate px-5 pb-20 pt-10 lg:px-10 lg:py-28">
      <h1 className="display display-xl max-w-2xl">Something went wrong</h1>
      <p className="mt-4 max-w-md text-lg">Please try again. If it keeps happening, contact us and we will help.</p>
      <button type="button" onClick={reset} className="mt-8 h-14 rounded-2xl bg-ink px-6 text-lg font-semibold text-paper">
        Try again
      </button>
    </div>
  );
}
