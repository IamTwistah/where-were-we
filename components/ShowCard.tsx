"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { bumpEpisode, markWatched } from "@/app/actions";
import {
  DAYS,
  SERVICES,
  SHOW_TYPES,
  STALE_AFTER_DAYS,
  STATUSES,
} from "@/lib/constants";
import { daysSince, lastWatchedLabel, localToday } from "@/lib/dates";
import type { ActionResult, Show } from "@/lib/types";
import ShowForm from "./ShowForm";

const noopSubscribe = () => () => {};

/** False during server render + hydration, true afterwards. Date labels
 *  depend on the device's clock/time zone, so we only show them client-side. */
function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Black or white text, whichever reads better on the given hex color. */
function textOn(hex: string): string {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? "#1f1f1f" : "#ffffff";
}

function progressLabel(show: Show): string | null {
  if (show.episode == null && show.season == null) return null;
  if (show.season == null) return `E${show.episode}`;
  if (show.episode == null) return `S${show.season}`;
  return `S${show.season} · E${show.episode}`;
}

function isStale(show: Show): boolean {
  if (show.status !== "watching" && show.status !== "paused") return false;
  if (show.last_watched_on) {
    return daysSince(show.last_watched_on) >= STALE_AFTER_DAYS;
  }
  return daysSince(show.created_at) >= STALE_AFTER_DAYS;
}

export default function ShowCard({ show }: { show: Show }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [pendingAction, setPendingAction] = useState<"watched" | "bump" | null>(
    null,
  );
  const isClient = useIsClient();

  const service = SERVICES.find((s) => s.id === show.service);
  const typeLabel = SHOW_TYPES.find((t) => t.id === show.type)?.label;
  const statusLabel = STATUSES.find((s) => s.id === show.status)?.label;
  const dayLabel = show.release_day
    ? DAYS.find((d) => d.id === show.release_day)?.label
    : null;
  const progress = progressLabel(show);
  const stale = isClient && isStale(show);

  function run(
    which: "watched" | "bump",
    action: (id: string, localDate: string) => Promise<ActionResult>,
  ) {
    setError(null);
    setPendingAction(which);
    startTransition(async () => {
      try {
        const result = await action(show.id, localToday());
        if (!result.ok) setError(result.error);
      } catch {
        setError("Couldn't save that. Check your connection and try again.");
      }
    });
  }

  return (
    <article
      className={`rounded-2xl border border-border bg-surface shadow-sm transition-opacity ${
        isPending ? "opacity-70" : ""
      }`}
    >
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="block w-full rounded-t-2xl p-4 pb-3 text-left hover:bg-surface-soft/40"
        aria-label={`Edit ${show.title}`}
      >
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
          {service && (
            <span
              className="rounded-full px-2.5 py-1"
              style={{ backgroundColor: service.color, color: textOn(service.color) }}
            >
              {service.label}
            </span>
          )}
          {typeLabel && (
            <span className="rounded-full bg-surface-soft px-2.5 py-1 text-muted">
              {typeLabel}
            </span>
          )}
          {show.status !== "watching" && statusLabel && (
            <span className="rounded-full border border-border px-2.5 py-1 text-muted">
              {statusLabel}
            </span>
          )}
          {stale && (
            <span className="rounded-full bg-stale px-2.5 py-1 text-stale-text">
              It&apos;s been a while
            </span>
          )}
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-3">
          <h2 className="min-w-0 break-words text-lg font-semibold leading-snug">
            {show.title}
          </h2>
          {progress && (
            <span className="shrink-0 font-mono text-base font-semibold text-accent">
              {progress}
            </span>
          )}
        </div>

        <p className="mt-1 text-sm text-muted">
          Last watched{" "}
          {isClient ? lastWatchedLabel(show.last_watched_on) : "…"}
          {dayLabel && <> · New eps: {dayLabel}</>}
        </p>
      </button>

      <div className="flex gap-2 px-4 pb-4">
        <button
          type="button"
          disabled={isPending}
          onClick={() => run("watched", markWatched)}
          className="min-h-11 flex-1 rounded-xl bg-accent px-3 text-sm font-semibold text-accent-text disabled:opacity-60"
        >
          {isPending && pendingAction === "watched" ? "Saving…" : "Watched tonight"}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => run("bump", bumpEpisode)}
          className="min-h-11 rounded-xl border border-border bg-surface-soft px-4 text-sm font-semibold disabled:opacity-60"
        >
          {isPending && pendingAction === "bump" ? "…" : "+1 ep"}
        </button>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="min-h-11 rounded-xl px-3 text-sm text-muted hover:bg-surface-soft"
        >
          Edit
        </button>
      </div>

      {error && (
        <p role="alert" className="px-4 pb-3 text-sm text-danger">
          {error}
        </p>
      )}

      {editing && (
        <ShowForm mode="edit" show={show} onClose={() => setEditing(false)} />
      )}
    </article>
  );
}
