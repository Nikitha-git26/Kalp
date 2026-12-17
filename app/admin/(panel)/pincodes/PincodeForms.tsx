"use client";

import { useActionState, useTransition } from "react";
import { addPincode, removePincode } from "../../actions";

export function AddPincodeForm() {
  const [state, action, pending] = useActionState(addPincode, null);
  return (
    <form action={action} className="mt-6 grid gap-3 rounded-2xl bg-blush/40 p-4 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
      <div>
        <label className="label" htmlFor="code">PIN code</label>
        <input id="code" name="code" className="field" inputMode="numeric" maxLength={6} placeholder="562149" required />
      </div>
      <div>
        <label className="label" htmlFor="label">Area name (optional)</label>
        <input id="label" name="label" className="field" placeholder="Bagaluru" />
      </div>
      <button type="submit" className="btn btn-primary" disabled={pending}>
        Add
      </button>
      {state?.error && <p className="text-sm text-rose sm:col-span-3">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-700 sm:col-span-3">{state.ok}</p>}
    </form>
  );
}

export function RemovePincodeButton({ code }: { code: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="text-sm text-rose underline underline-offset-4"
      disabled={pending}
      onClick={() => {
        if (confirm(`Stop delivering fresh flowers to ${code}?`)) start(() => removePincode(code));
      }}
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}
