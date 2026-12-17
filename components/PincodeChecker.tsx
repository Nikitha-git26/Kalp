"use client";

import { useState } from "react";
import { pincodeAllowed } from "@/lib/pricing";

export function PincodeChecker({ allowed }: { allowed: string[] }) {
  const [pin, setPin] = useState("");
  const valid = /^[0-9]{6}$/.test(pin);

  return (
    <div className="rounded-2xl border border-line p-4">
      <label htmlFor="pin-check" className="label">
        Fresh flowers are delivered in Bengaluru. Check your PIN code:
      </label>
      <input
        id="pin-check"
        className="field"
        inputMode="numeric"
        maxLength={6}
        placeholder="e.g. 560001"
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
      />
      {valid && (
        <p className={`mt-2 text-sm ${pincodeAllowed(pin, allowed) ? "text-emerald-700" : "text-rose"}`} role="status">
          {pincodeAllowed(pin, allowed)
            ? "Yes! We can deliver fresh flowers to this PIN code."
            : "Sorry, fresh flowers can't reach this PIN code. Our dried flower bouquet ships across India."}
        </p>
      )}
    </div>
  );
}
