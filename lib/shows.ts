import "server-only";
import { getDb } from "./supabase";
import type { Show } from "./types";

/**
 * All shows, most recently watched first (never-watched last). Shows watched on
 * the same day are ordered by whichever was touched last (+1, Watched tonight),
 * so the latest action always rises to the top.
 */
export async function listShows(): Promise<Show[]> {
  const { data, error } = await getDb()
    .from("shows")
    .select("*")
    .order("last_watched_on", { ascending: false, nullsFirst: false })
    .order("updated_at", { ascending: false });

  if (error) throw new Error(`Failed to load shows: ${error.message}`);
  return (data ?? []) as Show[];
}
