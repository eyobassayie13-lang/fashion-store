"use client";

import { useState } from "react";
import { AddressForm, type AddressValues } from "./account-forms";

export function AddressEditor({ address, subcities }: { address?: AddressValues; subcities: string[] }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return address ? (
      <button type="button" onClick={() => setOpen(true)} className="text-xs underline underline-offset-4">
        Edit
      </button>
    ) : (
      <button type="button" onClick={() => setOpen(true)} className="h-11 border border-ink px-6 text-xs font-semibold uppercase tracking-wider">
        Add a new address
      </button>
    );
  }
  return (
    <div className={address ? "fixed inset-0 z-50 overflow-y-auto bg-ink/40 p-4" : ""}>
      <div className={address ? "mx-auto mt-10 max-w-xl bg-paper p-6" : "border border-line p-6"}>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-wider">{address ? "Edit address" : "New address"}</h2>
          <button type="button" onClick={() => setOpen(false)} className="text-xs underline">
            Close
          </button>
        </div>
        <AddressForm address={address} subcities={subcities} onDone={() => setOpen(false)} />
      </div>
    </div>
  );
}
