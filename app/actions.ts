"use server";

import { revalidatePath } from "next/cache";
import { isAuthed } from "@/lib/auth";
import { DAYS, REVIEW_MAX, SERVICES, SHOW_TYPES, STATUSES } from "@/lib/constants";
import { getDb } from "@/lib/supabase";
import type { ActionResult, Show } from "@/lib/types";

type ShowInput = Pick<
  Show,
  | "title"
  | "service"
  | "type"
  | "status"
  | "season"
  | "episode"
  | "release_day"
  | "last_watched_on"
  | "rating"
  | "review"
  | "finished_on"
>;



const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const NOT_AUTHED: ActionResult = { ok: false, error: "Please log in again." };

function isValidDate(s: string): boolean {
  if (!DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

function str(formData: FormData, name: string): string {
  const v = formData.get(name);
  return typeof v === "string" ? v.trim() : "";
}

function pickId<T extends string>(
  value: string,
  options: readonly { id: T }[],
  label: string,
  fallback?: T
): T {
  if (value === "" && fallback !== undefined) return fallback;
  const match = options.find((o) => o.id === value);
  if (!match) throw new ValidationError(`Invalid ${label}.`);
  return match.id;
}

function optInt(value: string, label: string): number | null {
  if (value === "") return null;
  if (!/^\d+$/.test(value)) throw new ValidationError(`${label} must be a whole number (0 or more).`);
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n > 100000) throw new ValidationError(`${label} is too large.`);
  return n;
}

class ValidationError extends Error {}

function parseRating(value: string): number | null {
  if (value === "" || value === "0") return null;
  if (!/^[1-5]$/.test(value)) throw new ValidationError("Rating must be 1 to 5 stars.");
  return Number(value);
}

function parseReview(value: unknown): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  if (text.length > REVIEW_MAX) {
    throw new ValidationError(`Keep the note to ${REVIEW_MAX} characters.`);
  }
  return text === "" ? null : text;
}

function parseShow(formData: FormData): Partial<ShowInput> {
  const title = str(formData, "title");
  if (!title) throw new ValidationError("Title is required.");
  if (title.length > 200) throw new ValidationError("Title is too long.");

  const releaseDay = str(formData, "release_day");
  const lastWatched = str(formData, "last_watched_on");
  if (lastWatched !== "" && !isValidDate(lastWatched)) {
    throw new ValidationError("Last watched date must be YYYY-MM-DD.");
  }

  const input: Partial<ShowInput> = {
    title,
    service: pickId(str(formData, "service"), SERVICES, "service"),
    type: pickId(str(formData, "type"), SHOW_TYPES, "type", "series"),
    status: pickId(str(formData, "status"), STATUSES, "status", "watching"),
    season: optInt(str(formData, "season"), "Season"),
    episode: optInt(str(formData, "episode"), "Episode"),
    release_day: releaseDay === "" ? null : pickId(releaseDay, DAYS, "release day"),
  };
  // Only touch last_watched_on when the form actually sends it, so editing
  // a show (whose form has no date field) doesn't wipe its last-watched date.
  if (formData.has("rating")) {
    input.rating = parseRating(str(formData, "rating"));
  }
  if (formData.has("review")) {
    input.review = parseReview(formData.get("review"));
  }
  if (formData.has("last_watched_on")) {
    input.last_watched_on = lastWatched === "" ? null : lastWatched;
  }
  return input;
}

function fail(err: unknown, fallback: string): ActionResult {
  if (err instanceof ValidationError) return { ok: false, error: err.message };
  console.error(fallback, err);
  return { ok: false, error: fallback };
}

function checkId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 64;
}

export async function createShow(formData: FormData): Promise<ActionResult> {
  try {
    if (!(await isAuthed())) return NOT_AUTHED;
    const input = parseShow(formData);
    const { error } = await getDb().from("shows").insert(input);
    if (error) throw error;
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return fail(err, "Couldn't add the show. Please try again.");
  }
}

export async function updateShow(id: string, formData: FormData): Promise<ActionResult> {
  try {
    if (!(await isAuthed())) return NOT_AUTHED;
    if (!checkId(id)) return { ok: false, error: "Invalid show." };
    const input = parseShow(formData);
    const current = await getShow(id);
    if (!current) return { ok: false, error: "Show not found." };
    if (input.status === "finished" && current.status !== "finished") {
      const today = str(formData, "local_date");
      input.finished_on = isValidDate(today) ? today : new Date().toISOString().slice(0, 10);
    } else if (input.status && input.status !== "finished") {
      input.finished_on = null;
    }
    const { data, error } = await getDb().from("shows").update(input).eq("id", id).select("id");
    if (error) throw error;
    if (!data || data.length === 0) return { ok: false, error: "Show not found." };
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return fail(err, "Couldn't save the show. Please try again.");
  }
}

export async function deleteShow(id: string): Promise<ActionResult> {
  try {
    if (!(await isAuthed())) return NOT_AUTHED;
    if (!checkId(id)) return { ok: false, error: "Invalid show." };
    const { error } = await getDb().from("shows").delete().eq("id", id);
    if (error) throw error;
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return fail(err, "Couldn't delete the show. Please try again.");
  }
}

async function getShow(id: string): Promise<Pick<Show, "status" | "season" | "episode"> | null> {
  const { data, error } = await getDb()
    .from("shows")
    .select("status, season, episode")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function markWatched(id: string, localDate: string): Promise<ActionResult> {
  try {
    if (!(await isAuthed())) return NOT_AUTHED;
    if (!checkId(id)) return { ok: false, error: "Invalid show." };
    if (typeof localDate !== "string" || !isValidDate(localDate)) {
      return { ok: false, error: "Invalid date." };
    }
    const show = await getShow(id);
    if (!show) return { ok: false, error: "Show not found." };

    const patch: Partial<ShowInput> = { last_watched_on: localDate };
    if (show.status === "paused") patch.status = "watching";
    const { error } = await getDb().from("shows").update(patch).eq("id", id);
    if (error) throw error;
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return fail(err, "Couldn't mark as watched. Please try again.");
  }
}

export async function bumpEpisode(id: string, localDate: string): Promise<ActionResult> {
  try {
    if (!(await isAuthed())) return NOT_AUTHED;
    if (!checkId(id)) return { ok: false, error: "Invalid show." };
    if (typeof localDate !== "string" || !isValidDate(localDate)) {
      return { ok: false, error: "Invalid date." };
    }
    const show = await getShow(id);
    if (!show) return { ok: false, error: "Show not found." };

    const { error } = await getDb()
      .from("shows")
      .update({
        episode: (show.episode ?? 0) + 1,
        season: show.season ?? 1,
        last_watched_on: localDate,
      })
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return fail(err, "Couldn't update the episode. Please try again.");
  }
}

export async function finishShow(id: string, localDate: string): Promise<ActionResult> {
  try {
    if (!(await isAuthed())) return NOT_AUTHED;
    if (!checkId(id)) return { ok: false, error: "Invalid show." };
    if (typeof localDate !== "string" || !isValidDate(localDate)) {
      return { ok: false, error: "Invalid date." };
    }
    const { data, error } = await getDb()
      .from("shows")
      .update({ status: "finished", finished_on: localDate, last_watched_on: localDate })
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (!data || data.length === 0) return { ok: false, error: "Show not found." };
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return fail(err, "Couldn't mark it finished. Please try again.");
  }
}

export async function rateShow(
  id: string,
  rating: number | null,
  review: string,
): Promise<ActionResult> {
  try {
    if (!(await isAuthed())) return NOT_AUTHED;
    if (!checkId(id)) return { ok: false, error: "Invalid show." };
    const patch = {
      rating: parseRating(rating == null ? "" : String(rating)),
      review: parseReview(review),
    };
    const { data, error } = await getDb().from("shows").update(patch).eq("id", id).select("id");
    if (error) throw error;
    if (!data || data.length === 0) return { ok: false, error: "Show not found." };
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return fail(err, "Couldn't save the rating. Please try again.");
  }
}

export async function unfinishShow(id: string): Promise<ActionResult> {
  try {
    if (!(await isAuthed())) return NOT_AUTHED;
    if (!checkId(id)) return { ok: false, error: "Invalid show." };
    const { error } = await getDb()
      .from("shows")
      .update({ status: "watching", finished_on: null })
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/");
    return { ok: true };
  } catch (err) {
    return fail(err, "Couldn't undo. Please try again.");
  }
}
