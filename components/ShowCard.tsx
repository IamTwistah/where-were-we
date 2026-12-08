"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { bumpEpisode, finishShow, markWatched } from "@/app/actions";
import { DAYS, SERVICES, STALE_AFTER_DAYS } from "@/lib/constants";
import { daysSince, lastWatchedLabel, localToday } from "@/lib/dates";
import type { ActionResult, Show } from "@/lib/types";
import ServiceIcon from "./ServiceIcon";
import { Stars } from "./StarRating";
import ShowForm from "./ShowForm";

/* ---------- shared helpers ---------- */

const noopSubscribe = () => () => {};
/** False on the server, true in the browser. Date labels depend on the phone's clock. */
export function useIsClient(): boolean {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}

export function progressLabel(show: Show): string | null {
  if (show.episode == null && show.season == null) return null;
  if (show.season == null) return `E${show.episode}`;
  if (show.episode == null) return `S${show.season}`;
  return `S${show.season} · E${show.episode}`;
}

export function isStale(show: Show): boolean {
  if (show.status !== "watching" && show.status !== "paused") return false;
  return daysSince(show.last_watched_on ?? show.created_at) >= STALE_AFTER_DAYS;
}

function dayLabel(show: Show): string | null {
  return show.release_day ? (DAYS.find((d) => d.id === show.release_day)?.label ?? null) : null;
}

type Which = "watched" | "bump" | "finish";

/** Called after a show is marked finished, so the board can open the rating sheet. */
export type OnFinished = (show: Show) => void;

/** Runs the two quick actions, with pending + a short "done" state for feedback. */
function useQuickActions(show: Show, onFinished?: OnFinished) {
  const [isPending, startTransition] = useTransition();
  const [pending, setPending] = useState<Which | null>(null);
  const [done, setDone] = useState<Which | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function run(which: Which) {
    const action: (id: string, d: string) => Promise<ActionResult> =
      which === "watched" ? markWatched : which === "bump" ? bumpEpisode : finishShow;
    setError(null);
    setPending(which);
    startTransition(async () => {
      try {
        const result = await action(show.id, localToday());
        if (!result.ok) {
          setError(result.error);
          return;
        }
        navigator.vibrate?.(8);
        if (which === "finish") {
          onFinished?.(show);
          return;
        }
        setDone(which);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setDone(null), 1600);
      } catch {
        setError("Couldn't save that. Check your connection.");
      } finally {
        setPending(null);
      }
    });
  }
  return { run, isPending, pending, done, error };
}

function Check({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden
      className="inline-block size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
    />
  );
}

/* ---------- Up Next: the hero card for the show you watched most recently ---------- */

export function UpNextCard({ show, onFinished }: { show: Show; onFinished?: OnFinished }) {
  const [editing, setEditing] = useState(false);
  const { run, isPending, pending, done, error } = useQuickActions(show, onFinished);
  const isClient = useIsClient();
  const svc = SERVICES.find((s) => s.id === show.service);
  const progress = progressLabel(show);
  const day = dayLabel(show);
  const stale = isClient && isStale(show);

  return (
    <article className="relative animate-rise overflow-hidden rounded-[22px] bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_24px_rgba(0,0,0,0.06)]">
      {/* soft wash of the service's brand color */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-40 opacity-[0.16] dark:opacity-25"
        style={{
          background: `radial-gradient(120% 100% at 0% 0%, ${svc?.color ?? "#888"} 0%, transparent 70%)`,
        }}
      />
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="pressable absolute right-4 top-4 z-10 h-8 rounded-full bg-surface-2/80 px-3.5 text-[13px] font-semibold text-muted backdrop-blur before:absolute before:-inset-1.5 before:content-['']"
      >
        Edit
      </button>
      <button
        type="button"
        onClick={() => setEditing(true)}
        aria-label={`Edit ${show.title}`}
        className="relative block w-full px-5 pb-4 pt-5 text-left"
      >
        <p className="text-[13px] font-semibold uppercase tracking-[0.06em] text-accent">
          Up Next
        </p>
        <div className="mt-3 flex items-center gap-4">
          <ServiceIcon service={show.service} size={64} />
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 text-[22px] font-bold leading-tight tracking-[-0.01em]">
              {show.title}
            </h2>
            <p className="mt-1 text-[15px] text-muted">
              {svc?.label}
              {show.status === "paused" && " · Paused"}
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-[13px] text-muted">You left off at</p>
            <p className="font-rounded text-[28px] font-bold leading-none tracking-tight tabular-nums">
              {progress ?? "—"}
            </p>
          </div>
          <div className="text-right text-[13px] leading-5 text-muted">
            <p className={stale ? "font-medium text-stale" : ""}>
              {!isClient
                ? " "
                : show.last_watched_on
                  ? `Watched ${lastWatchedLabel(show.last_watched_on)}`
                  : "Not started yet"}
            </p>
            {day && <p>New episodes {day}</p>}
          </div>
        </div>
      </button>

      <div className="relative flex gap-2.5 px-5 pb-5">
        <button
          type="button"
          disabled={isPending}
          onClick={() => run("watched")}
          className={`pressable flex h-[50px] flex-1 items-center justify-center gap-2 rounded-[14px] text-[17px] font-semibold disabled:opacity-70 ${
            done === "watched" ? "bg-success text-white" : "bg-accent text-accent-text"
          }`}
        >
          {pending === "watched" ? (
            <Spinner />
          ) : done === "watched" ? (
            <>
              <Check className="size-5 animate-pop" /> Watched
            </>
          ) : (
            "Watched tonight"
          )}
        </button>
        <button
          type="button"
          disabled={isPending}
          onClick={() => run("bump")}
          aria-label="+1 ep"
          className={`pressable flex h-[50px] min-w-[84px] items-center justify-center rounded-[14px] px-4 text-[17px] font-semibold disabled:opacity-70 ${
            done === "bump" ? "bg-success/15 text-success" : "bg-surface-2 text-text"
          }`}
        >
          {pending === "bump" ? <Spinner /> : done === "bump" ? <Check className="size-5 animate-pop" /> : "+1 ep"}
        </button>
      </div>

      <div className="relative px-5 pb-5 -mt-2.5">
        <button
          type="button"
          disabled={isPending}
          onClick={() => run("finish")}
          className="pressable flex h-[44px] w-full items-center justify-center gap-2 rounded-[14px] bg-surface-2 text-[16px] font-semibold text-text disabled:opacity-70"
        >
          {pending === "finish" ? (
            <Spinner />
          ) : (
            <>
              <Check className="size-[18px] text-success" /> Mark as Finished
            </>
          )}
        </button>
      </div>

      {error && (
        <p role="alert" className="relative px-5 pb-4 text-[13px] text-danger">
          {error}
        </p>
      )}
      {editing && (
        <ShowForm mode="edit" show={show} onClose={() => setEditing(false)} onFinished={onFinished} />
      )}
    </article>
  );
}

/* ---------- A row in the inset grouped list ---------- */

function shortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export function ShowRow({
  show,
  onFinished,
  onSelect,
}: {
  show: Show;
  onFinished?: OnFinished;
  /** When set (Watching tab), tapping the row brings it up into the Up Next card. */
  onSelect?: (show: Show) => void;
}) {
  const [editing, setEditing] = useState(false);
  const { run, isPending, pending, done, error } = useQuickActions(show);
  const isClient = useIsClient();
  const progress = progressLabel(show);
  const stale = isClient && isStale(show);
  const inactive = show.status === "finished" || show.status === "dropped";
  const dimmed = show.status === "dropped";

  const meta = [
    show.status === "paused" || show.status === "dropped"
      ? show.status[0].toUpperCase() + show.status.slice(1)
      : null,
    progress,
  ].filter(Boolean);

  return (
    <article className="relative flex items-center gap-3 pl-4 pr-2">
      <button
        type="button"
        onClick={() => (onSelect ? onSelect(show) : setEditing(true))}
        aria-label={onSelect ? `Open ${show.title}` : `Edit ${show.title}`}
        className="flex min-h-[68px] min-w-0 flex-1 items-center gap-3 py-2.5 text-left active:opacity-60"
      >
        <ServiceIcon
          service={show.service}
          size={46}
          className={dimmed ? "opacity-50 grayscale-[0.4]" : ""}
        />
        <div className="min-w-0 flex-1">
          <h3
            className={`truncate text-[17px] font-semibold leading-snug ${dimmed ? "text-muted" : ""}`}
          >
            {show.title}
          </h3>
          {show.status === "finished" ? (
            <>
              <p className="flex items-center gap-1.5 text-[13px] leading-5 text-muted">
                {show.rating ? <Stars value={show.rating} /> : <span>Not rated</span>}
                {show.finished_on && isClient && <span>· {shortDate(show.finished_on)}</span>}
              </p>
              {show.review && (
                <p className="line-clamp-2 text-[13px] italic leading-[18px] text-muted">
                  “{show.review}”
                </p>
              )}
            </>
          ) : (
            <p className="line-clamp-2 text-[13px] leading-5 text-muted">
              {meta.length > 0 && <span className="tabular-nums">{meta.join(" · ")}</span>}
              {meta.length > 0 && " · "}
              <span className={stale ? "font-medium text-stale" : ""}>
                {isClient ? lastWatchedLabel(show.last_watched_on) : " "}
              </span>
            </p>
          )}
        </div>
      </button>

      {!inactive && (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={isPending}
            onClick={() => run("bump")}
            aria-label="+1 ep"
            className={`pressable flex h-8 min-w-[52px] items-center justify-center rounded-full px-3 text-[15px] font-semibold disabled:opacity-60 ${
              done === "bump" ? "bg-success/15 text-success" : "bg-accent/12 text-accent"
            }`}
          >
            {pending === "bump" ? <Spinner /> : done === "bump" ? <Check className="size-4 animate-pop" /> : "+1"}
          </button>
          {onSelect && (
            // iOS-style chevron: tells you the row opens. Tapping it does the same as the row.
            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              onClick={() => onSelect(show)}
              className="flex h-11 w-7 items-center justify-center text-faint"
            >
              <svg viewBox="0 0 24 24" className="size-[17px]" fill="none">
                <path
                  d="M9 5.5l6.5 6.5L9 18.5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="absolute bottom-0.5 left-[74px] text-[12px] text-danger">
          {error}
        </p>
      )}
      {editing && (
        <ShowForm mode="edit" show={show} onClose={() => setEditing(false)} onFinished={onFinished} />
      )}
    </article>
  );
}
