// Date helpers that work in the DEVICE's local time zone (not UTC), so
// "today" means today where the phone is.

const DAY_MS = 24 * 60 * 60 * 1000;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Today's date on this device as "YYYY-MM-DD". */
export function localToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Local midnight for an ISO value. A plain "YYYY-MM-DD" is read as a local
 * calendar date; a full timestamp is converted to the device's local date.
 */
function localMidnight(iso: string): Date {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const d = new Date(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Whole calendar days between the given date and today (local). 0 = today. */
export function daysSince(isoDate: string): number {
  const then = localMidnight(isoDate);
  const now = localMidnight(localToday());
  if (Number.isNaN(then.getTime())) return 0;
  // Math.round absorbs the 23h/25h days around daylight-saving changes.
  return Math.round((now.getTime() - then.getTime()) / DAY_MS);
}

/** "today", "yesterday", "3 days ago", "2 weeks ago", "never", ... */
export function lastWatchedLabel(iso: string | null): string {
  if (!iso) return "never";
  const days = daysSince(iso);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  const years = Math.floor(days / 365);
  return years === 1 ? "a year ago" : `${years} years ago`;
}
