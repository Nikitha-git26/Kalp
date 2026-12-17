"use client";

export function QuantityStepper({ value, onChange, max = 10 }: { value: number; onChange: (q: number) => void; max?: number }) {
  return (
    <div className="flex items-center rounded-full border border-line bg-white">
      <button
        type="button"
        className="h-11 w-10 text-lg disabled:opacity-30"
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <span className="w-6 text-center tabular-nums" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className="h-11 w-10 text-lg disabled:opacity-30"
        aria-label="Increase quantity"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
