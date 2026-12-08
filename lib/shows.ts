import "server-only";
import { getDb } from "./supabase";
import type { Show } from "./types";

/** All shows, most recently watched first (never-watched last), then newest first. */
export async function listShows(): Promise<Show[]> {
  const { data, error } = await getDb()
    .from("shows")
    .select("*")
    .order("last_watched_on", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Failed to load shows: ${error.message}`);
  return (data ?? []) as Show[];
}
