"use server";

import { revalidatePath } from "next/cache";
import { isAuthed } from "@/lib/auth";
import { DAYS, SERVICES, SHOW_TYPES, STATUSES } from "@/lib/constants";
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
