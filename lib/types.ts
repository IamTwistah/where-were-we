import type { DayId, ServiceId, ShowTypeId, StatusId } from "./constants";

/** A row of the `shows` table. Dates are ISO strings. */
export type Show = {
  id: string;
  title: string;
  service: ServiceId;
  type: ShowTypeId;
  status: StatusId;
  season: number | null;
  episode: number | null;
  release_day: DayId | null;
  last_watched_on: string | null; // "YYYY-MM-DD"
  rating: number | null; // 1–5 stars, shared
  review: string | null; // up to 300 characters
  finished_on: string | null; // "YYYY-MM-DD"
  created_at: string;
  updated_at: string;
};

/** Result shape every server action returns. */
export type ActionResult = { ok: true } | { ok: false; error: string };
