import { parseAvatarKey, getDefaultAvatarConfig, type AvatarConfig } from "@/lib/avataaars";

/** Inline SVG fallback shown while the external avataaars.io image loads or when offline.
 *  Uses the first letter of the alt text drawn on a coloured circle. */
function AvatarFallback({ size, seed }: { size: number; seed: string }) {
  // deterministic colour from the first char code
  const hue = ((seed.charCodeAt(0) ?? 65) * 47) % 360;
  const letter = (seed[0] ?? "؟").toUpperCase();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      style={{ borderRadius: "50%", flexShrink: 0 }}
    >
      <circle cx="24" cy="24" r="24" fill={`hsl(${hue},55%,60%)`} />
      <text
        x="24"
        y="24"
        dominantBaseline="central"
        textAnchor="middle"
        fontSize="22"
        fontWeight="bold"
        fill="#fff"
        fontFamily="system-ui,sans-serif"
      >
        {letter}
      </text>
    </svg>
  );
}

/**
 * Avataaars-based Avatar component.
 * Shows an inline SVG placeholder while the image loads and if it fails to load
 * (e.g. offline) so the UI never shows a broken image icon.
 */
export function Avatar({ k, size = 48 }: { k: string; size?: number }) {
  let config: AvatarConfig;

  try {
    config = parseAvatarKey(k);
  } catch {
    config = getDefaultAvatarConfig();
  }

  config.avatarStyle = "Circle";
  // Same-origin proxy (/api/avatar) instead of the external avataaars.io URL:
  // cached by the service worker like any other asset, no CSP exception needed,
  // and keeps working offline after the first load.
  const url = `/api/avatar?cfg=${encodeURIComponent(JSON.stringify(config))}`;

  // Use a stable seed for the fallback colour/letter derived from the config
  const seed = config.topType ?? config.hairColor ?? "A";

  return (
    <span
      style={{ position: "relative", display: "inline-flex", width: size, height: size, flexShrink: 0 }}
    >
      {/* Fallback always rendered underneath */}
      <span style={{ position: "absolute", inset: 0 }}>
        <AvatarFallback size={size} seed={seed} />
      </span>
      {/* Real image on top — disappears on error so fallback shows through */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size, position: "relative", borderRadius: "50%" }}
        loading="lazy"
        onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
      />
    </span>
  );
}

// Export for backward compatibility with old code
export { AVATAR_PRESETS as AVATARS } from "@/lib/avataaars";
