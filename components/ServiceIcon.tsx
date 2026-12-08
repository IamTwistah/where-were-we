import { SERVICES, type ServiceId } from "@/lib/constants";

/**
 * A streaming service as an iOS-style app icon: brand background, logo on top,
 * continuous rounded corners. `size` is in px.
 */
export default function ServiceIcon({
  service,
  size = 44,
  className = "",
}: {
  service: ServiceId;
  size?: number;
  className?: string;
}) {
  const svc = SERVICES.find((s) => s.id === service) ?? SERVICES[SERVICES.length - 1];
  const { tile } = svc;
  return (
    <span
      role="img"
      aria-label={svc.label}
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.2237, // iOS app-icon corner ratio
        background: tile.bg,
        boxShadow:
          "inset 0 0 0 0.5px rgba(255,255,255,0.12), 0 1px 2px rgba(0,0,0,0.12)",
      }}
    >
      {tile.logo ? (
        // Plain <img>: tiny local SVGs, no need for next/image here.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={tile.logo}
          alt=""
          draggable={false}
          style={{ width: `${tile.width}%`, height: "auto", maxHeight: "70%" }}
        />
      ) : (
        <svg viewBox="0 0 24 24" width={size * 0.42} height={size * 0.42} aria-hidden>
          <path d="M8 5.5v13l11-6.5z" fill="#fff" />
        </svg>
      )}
    </span>
  );
}
