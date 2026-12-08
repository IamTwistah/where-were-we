"use client";

/** iOS segmented control. Options are { id, label }. */
export default function Segmented<T extends string>({
  options,
  value,
  onChange,
  name,
  size = "md",
}: {
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
  name: string;
  size?: "sm" | "md";
}) {
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  const h = size === "sm" ? "h-8 text-[13px]" : "h-9 text-sm";
  return (
    <div
      role="radiogroup"
      aria-label={name}
      className={`relative grid rounded-[9px] bg-surface-2 p-[2px] ${h}`}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      <span
        aria-hidden
        className="absolute bottom-[2px] top-[2px] rounded-[7px] bg-surface shadow-[0_3px_8px_rgba(0,0,0,0.12),0_3px_1px_rgba(0,0,0,0.04)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] dark:bg-[#636366]"
        style={{
          left: 2,
          width: `calc((100% - 4px) / ${options.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={o.id === value}
          onClick={() => onChange(o.id)}
          className={`relative z-10 truncate px-2 font-medium transition-colors ${
            o.id === value ? "text-text" : "text-muted"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
