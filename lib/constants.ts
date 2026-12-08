// Edit these lists to add/rename options. `id` values are stored in the database
// (and checked by a constraint), so adding a new id also needs a small DB migration.

// `tile` is the app-icon look used everywhere a service appears: the tile's
// background, the logo file in /public/logos, and how wide the logo sits (% of tile).
export const SERVICES = [
  { id: "netflix", label: "Netflix", color: "#E50914", tile: { bg: "#141414", logo: "/logos/netflix.svg", width: 34 } },
  { id: "prime", label: "Prime Video", color: "#0779FF", tile: { bg: "linear-gradient(160deg,#2E8FFF,#0560D9)", logo: "/logos/prime.svg", width: 80 } },
  { id: "disney", label: "Disney+", color: "#316777", tile: { bg: "radial-gradient(130% 100% at 50% 115%,#6CC1D7 0%,#316777 38%,#204451 62%,#0F1829 100%)", logo: "/logos/disney.svg", width: 80 } },
  { id: "hulu", label: "Hulu", color: "#1CE783", tile: { bg: "radial-gradient(140% 70% at 50% -5%,#1E5A3E 0%,#0C1F17 45%,#050B08 100%)", logo: "/logos/hulu.svg", width: 64 } },
  { id: "crave", label: "Crave", color: "#14A8F0", tile: { bg: "radial-gradient(150% 75% at 50% -10%,#2457E6 0%,#0B1E7A 35%,#050A2E 70%,#03061C 100%)", logo: "/logos/crave.svg", width: 72 } },
  { id: "apple", label: "Apple TV", color: "#B99BFF", tile: { bg: "#000000", logo: "/logos/apple.svg", width: 70 } },
  { id: "paramount", label: "Paramount+", color: "#0064FF", tile: { bg: "radial-gradient(130% 110% at 30% 0%,#2E86FF 0%,#0A66FF 45%,#0050E6 100%)", logo: "/logos/paramount.svg", width: 74 } },
  { id: "other", label: "Other", color: "#8E8E93", tile: { bg: "linear-gradient(160deg,#A1A1A6,#6E6E73)", logo: null, width: 0 } },
] as const;

export const SHOW_TYPES = [
  { id: "series", label: "Series" },
  { id: "docuseries", label: "Docu-series" },
  { id: "documentary", label: "Documentary" },
] as const;

export const STATUSES = [
  { id: "watching", label: "Watching" },
  { id: "paused", label: "Paused" },
  { id: "finished", label: "Finished" },
  { id: "dropped", label: "Dropped" },
] as const;

export const DAYS = [
  { id: "mon", label: "Mon" },
  { id: "tue", label: "Tue" },
  { id: "wed", label: "Wed" },
  { id: "thu", label: "Thu" },
  { id: "fri", label: "Fri" },
  { id: "sat", label: "Sat" },
  { id: "sun", label: "Sun" },
] as const;

/** Days without watching before a card shows the "it's been a while" tag. */
export const STALE_AFTER_DAYS = 14;

export type ServiceId = (typeof SERVICES)[number]["id"];
export type ShowTypeId = (typeof SHOW_TYPES)[number]["id"];
export type StatusId = (typeof STATUSES)[number]["id"];
export type DayId = (typeof DAYS)[number]["id"];

/** Longest note allowed on a finished show (the DB enforces it too). */
export const REVIEW_MAX = 300;
