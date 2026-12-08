"use client";

const STAR =
  "M12 2.8l2.82 5.72 6.31.92-4.56 4.45 1.08 6.29L12 17.21l-5.65 2.97 1.08-6.29L2.87 9.44l6.31-.92z";

/** Read-only stars, for list rows. */
export function Stars({ value, size = 13 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-[1px] align-[-1px]" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} viewBox="0 0 24 24" width={size} height={size} aria-hidden>
          <path
            d={STAR}
            className={n <= value ? "fill-accent" : "fill-faint/40"}
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}

/** Tappable 5-star rating. Tap a star to set it; tap the same star again to clear. */
export default function StarRating({
  value,
  onChange,
  size = 40,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  size?: number;
}) {
  return (
    <div role="radiogroup" aria-label="Rating" className="flex items-center justify-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const on = value != null && n <= value;
        return (
          <button
            key={`${n}-${on}`}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
            onClick={() => onChange(value === n ? null : n)}
            className="pressable flex min-h-11 min-w-11 items-center justify-center"
          >
            <svg
              viewBox="0 0 24 24"
              width={size}
              height={size}
              aria-hidden
              className={on ? "animate-pop" : ""}
            >
              <path
                d={STAR}
                strokeWidth="1.6"
                strokeLinejoin="round"
                className={on ? "fill-accent stroke-accent" : "fill-transparent stroke-faint"}
              />
            </svg>
          </button>
        );
      })}
    </div>
  );
}
