// Edit these lists to add/rename options. `id` values are stored in the database
// (and checked by a constraint), so adding a new id also needs a small DB migration.

export const SERVICES = [
  { id: "netflix", label: "Netflix", color: "#E50914" },
  { id: "prime", label: "Prime Video", color: "#00A8E1" },
  { id: "disney", label: "Disney+", color: "#113CCF" },
  { id: "hulu", label: "Hulu", color: "#1CE783" },
  { id: "crave", label: "Crave", color: "#0072CE" },
  { id: "apple", label: "Apple TV", color: "#555555" },
  { id: "other", label: "Other", color: "#8B5CF6" },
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
