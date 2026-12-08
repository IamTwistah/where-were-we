"use client";

import { useEffect, useId, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { createShow, deleteShow, finishShow, updateShow } from "@/app/actions";
import { ReviewBox } from "@/components/FinishSheet";
import type { OnFinished } from "@/components/ShowCard";
import StarRating from "@/components/StarRating";
import { localToday } from "@/lib/dates";
import ServiceIcon from "@/components/ServiceIcon";
import Segmented from "@/components/Segmented";
import {
  DAYS,
  SERVICES,
  SHOW_TYPES,
  STATUSES,
  type DayId,
  type ServiceId,
  type ShowTypeId,
  type StatusId,
} from "@/lib/constants";
import type { ActionResult, Show } from "@/lib/types";

type Props =
  | { mode: "add"; show?: undefined; onClose: () => void; onFinished?: undefined }
  | { mode: "edit"; show: Show; onClose: () => void; onFinished?: OnFinished };

const DAY_NAMES: Record<DayId, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export default function ShowForm({ mode, show, onClose, onFinished }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"save" | "delete" | "finish" | null>(null);
  const titleId = useId();
  const titleInputRef = useRef<HTMLInputElement>(null);

  const [service, setService] = useState<ServiceId | "">(show?.service ?? "");
  const [title, setTitle] = useState(show?.title ?? "");
  const [type, setType] = useState<ShowTypeId>(show?.type ?? "series");
  const [status, setStatus] = useState<StatusId>(show?.status ?? "watching");
  const [season, setSeason] = useState(show?.season != null ? String(show.season) : "");
  const [episode, setEpisode] = useState(show?.episode != null ? String(show.episode) : "");
  const [releaseDay, setReleaseDay] = useState<DayId | "">(show?.release_day ?? "");
  const [rating, setRating] = useState<number | null>(show?.rating ?? null);
  const [review, setReview] = useState(show?.review ?? "");

  const canSave = service !== "" && title.trim() !== "" && !isPending;

  // Escape closes; lock background scroll while open.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  function pickService(id: ServiceId) {
    const firstPick = service === "";
    setService(id);
    // In add mode, jump to the title once a service is chosen (not on open,
    // so the keyboard doesn't cover the logo grid).
    if (mode === "add" && firstPick && title.trim() === "") {
      requestAnimationFrame(() => titleInputRef.current?.focus({ preventScroll: true }));
    }
  }

  function submit(which: "save" | "delete", fn: () => Promise<ActionResult>) {
    setError(null);
    setBusy(which);
    startTransition(async () => {
      try {
        const result = await fn();
        if (result.ok) onClose();
        else setError(result.error);
      } catch {
        setError("Couldn't save that. Check your connection and try again.");
      }
    });
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSave) return;
    const formData = new FormData(e.currentTarget);
    submit("save", () =>
      mode === "edit" ? updateShow(show.id, formData) : createShow(formData),
    );
  }

  function handleDelete() {
    if (mode !== "edit") return;
    if (!confirm(`Delete "${show.title}"? This can't be undone.`)) return;
    submit("delete", () => deleteShow(show.id));
  }

  // Finish straight from the sheet, then hand off to the board's rating sheet.
  function handleFinish() {
    if (mode !== "edit") return;
    setError(null);
    setBusy("finish");
    startTransition(async () => {
      try {
        const result = await finishShow(show.id, localToday());
        if (!result.ok) {
          setError(result.error);
          return;
        }
        onClose();
        onFinished?.(show);
      } catch {
        setError("Couldn't save that. Check your connection and try again.");
      }
    });
  }

  const saving = isPending && busy === "save";

  // Rendered into <body> so animated/transformed parents (list rows) can't trap it.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-black/40 sm:items-center sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[94dvh] w-full animate-sheet-up flex-col overflow-hidden rounded-t-[14px] bg-background font-sans text-text ring-1 ring-separator sm:shadow-2xl sm:max-h-[min(94dvh,880px)] sm:max-w-[540px] sm:rounded-[14px]"
      >
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col" noValidate>
          {/* Hidden fields keep FormData identical to the server's contract. */}
          <input type="hidden" name="service" value={service} />
          <input type="hidden" name="type" value={type} />
          <input type="hidden" name="status" value={status} />
          <input type="hidden" name="release_day" value={releaseDay} />
          {/* The phone's date, used if this save marks the show finished. */}
          <input type="hidden" name="local_date" value={mode === "edit" ? localToday() : ""} />
          {/* Rating + note are only sent for finished shows, so they're never wiped by accident. */}
          {status === "finished" && <input type="hidden" name="rating" value={rating ?? ""} />}

          {/* Grabber + nav bar */}
          <header className="shrink-0 border-b border-separator bg-background">
            <div aria-hidden className="flex justify-center pt-[6px] sm:hidden">
              <span className="h-[5px] w-9 rounded-full bg-faint/60" />
            </div>
            <div className="grid h-[52px] grid-cols-[1fr_auto_1fr] items-center px-2 sm:h-14">
              <button
                type="button"
                onClick={onClose}
                disabled={isPending}
                className="pressable justify-self-start rounded-lg px-2 py-2 text-[17px] text-accent disabled:opacity-40"
              >
                Cancel
              </button>
              <h2 id={titleId} className="text-[17px] font-semibold">
                {mode === "add" ? "New Show" : "Edit Show"}
              </h2>
              <button
                type="submit"
                disabled={!canSave}
                aria-busy={saving || undefined}
                className="pressable flex min-w-11 items-center justify-end gap-1.5 justify-self-end rounded-lg px-2 py-2 text-[17px] font-semibold text-accent disabled:text-faint disabled:active:scale-100"
              >
                {saving ? (
                  <>
                    <Spinner />
                    <span className="sr-only">Saving…</span>
                  </>
                ) : mode === "add" ? (
                  "Add"
                ) : (
                  "Save"
                )}
              </button>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(28px,calc(env(safe-area-inset-bottom)+16px))] sm:px-5">
            {error && (
              <p role="alert" className="animate-fade-in px-4 pt-3 text-[13px] leading-snug text-danger">
                {error}
              </p>
            )}

            {/* SERVICE */}
            <Section header="Service" first>
              <ServicePicker value={service} onChange={pickService} />
            </Section>

            {/* TITLE */}
            <Section header="Title">
              <Group>
                <label htmlFor={`${titleId}-title`} className="sr-only">
                  Title
                </label>
                <input
                  ref={titleInputRef}
                  id={`${titleId}-title`}
                  name="title"
                  type="text"
                  required
                  maxLength={200}
                  autoComplete="off"
                  autoCapitalize="words"
                  enterKeyHint="done"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Show or documentary title"
                  className="block h-12 w-full bg-transparent px-4 text-[17px] text-text outline-none placeholder:text-faint"
                />
              </Group>
            </Section>

            {/* DETAILS */}
            <Section header="Details">
              <Group>
                <div className="flex flex-col gap-2.5 px-4 py-3">
                  <span className="text-[15px] text-muted">Type</span>
                  <Segmented
                    name="Type"
                    options={SHOW_TYPES}
                    value={type}
                    onChange={setType}
                  />
                </div>
                <div className="flex flex-col gap-2.5 px-4 py-3">
                  <span className="text-[15px] text-muted">Status</span>
                  <Segmented
                    name="Status"
                    size="sm"
                    options={STATUSES}
                    value={status}
                    onChange={setStatus}
                  />
                </div>
                <StepperRow label="Season" name="season" value={season} onChange={setSeason} />
                <StepperRow label="Episode" name="episode" value={episode} onChange={setEpisode} />
              </Group>
            </Section>

            {/* NEW EPISODES */}
            <Section header="New episodes" footer="Optional — when new episodes drop.">
              <Group>
                <div
                  role="radiogroup"
                  aria-label="New episodes on"
                  className="flex items-center justify-between gap-1 px-3 py-3 sm:px-4"
                >
                  {DAYS.map((d) => {
                    const on = releaseDay === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={DAY_NAMES[d.id]}
                        onClick={() => setReleaseDay(on ? "" : d.id)}
                        className={`pressable flex size-[38px] items-center justify-center rounded-full text-[15px] font-semibold transition-colors ${
                          on ? "bg-accent text-accent-text" : "bg-surface-2 text-text"
                        }`}
                      >
                        {d.label[0]}
                      </button>
                    );
                  })}
                </div>
              </Group>
            </Section>

            {status === "finished" && (
              <Section header="Your rating">
                <Group>
                  <div className="py-2">
                    <StarRating value={rating} onChange={setRating} size={34} />
                  </div>
                  <ReviewBox name="review" value={review} onChange={setReview} />
                </Group>
              </Section>
            )}

            {mode === "edit" && show.status !== "finished" && status !== "finished" && (
              <Section>
                <Group>
                  <button
                    type="button"
                    onClick={handleFinish}
                    disabled={isPending}
                    className="flex min-h-11 w-full items-center justify-center gap-2 px-4 py-3 text-[17px] font-medium text-accent transition-colors active:bg-surface-2 disabled:opacity-50"
                  >
                    {isPending && busy === "finish" ? "Finishing…" : "Mark as Finished"}
                  </button>
                </Group>
              </Section>
            )}

            {mode === "edit" && (
              <Section>
                <Group>
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={isPending}
                    className="flex min-h-11 w-full items-center justify-center px-4 py-3 text-[17px] text-danger transition-colors active:bg-surface-2 disabled:opacity-50"
                  >
                    {isPending && busy === "delete" ? "Deleting…" : "Delete Show"}
                  </button>
                </Group>
              </Section>
            )}
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/* ---------------------------------------------------------------- pieces */

function Section({
  header,
  footer,
  first,
  children,
}: {
  header?: string;
  footer?: string;
  first?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={first ? "mt-5" : "mt-7"}>
      {header && (
        <h3 className="mb-[7px] px-4 text-[13px] uppercase tracking-[0.02em] text-muted">
          {header}
        </h3>
      )}
      {children}
      {footer && <p className="mt-[7px] px-4 text-[13px] leading-snug text-muted">{footer}</p>}
    </section>
  );
}

function Group({ children }: { children: React.ReactNode }) {
  return (
    <div className="divide-y divide-separator overflow-hidden rounded-[10px] bg-surface">
      {children}
    </div>
  );
}

function ServicePicker({
  value,
  onChange,
}: {
  value: ServiceId | "";
  onChange: (id: ServiceId) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selectedIndex = SERVICES.findIndex((s) => s.id === value);
  const focusIndex = selectedIndex === -1 ? 0 : selectedIndex;

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const n = SERVICES.length;
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % n;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + n) % n;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = n - 1;
    if (next === -1) return;
    e.preventDefault();
    refs.current[next]?.focus();
    onChange(SERVICES[next].id);
  }

  return (
    <div
      role="radiogroup"
      aria-label="Service"
      aria-required="true"
      className="grid grid-cols-4 gap-x-1 gap-y-4 rounded-[10px] bg-surface px-2 py-4 sm:grid-cols-7 sm:gap-x-0 sm:px-2"
    >
      {SERVICES.map((s, i) => {
        const on = s.id === value;
        return (
          <button
            key={s.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={i === focusIndex ? 0 : -1}
            onClick={() => onChange(s.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className="pressable group flex flex-col items-center gap-1.5 rounded-xl py-0.5 outline-none"
          >
            <span
              className={`relative rounded-[13px] transition-shadow duration-200 group-focus-visible:ring-2 group-focus-visible:ring-accent/50 group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-surface ${
                on ? "ring-2 ring-accent ring-offset-2 ring-offset-surface" : ""
              }`}
            >
              <span aria-hidden className="block">
                <ServiceIcon service={s.id} size={58} />
              </span>
              {on && (
                <span
                  aria-hidden
                  className="absolute -right-[7px] -top-[7px] flex size-[22px] animate-pop items-center justify-center rounded-full border-2 border-surface bg-accent text-accent-text"
                >
                  <svg viewBox="0 0 16 16" width="11" height="11" fill="none">
                    <path
                      d="M3.5 8.5l3 3 6-7"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              )}
            </span>
            <span
              className={`max-w-full truncate whitespace-nowrap px-0.5 text-[11.5px] leading-tight tracking-[-0.01em] sm:max-w-none sm:overflow-visible ${
                on ? "font-semibold text-text" : "text-muted"
              }`}
            >
              {s.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function StepperRow({
  label,
  name,
  value,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const id = useId();
  const n = value === "" ? null : Number(value);

  function step(delta: 1 | -1) {
    if (n === null) {
      if (delta === 1) onChange("1");
      return;
    }
    const next = n + delta;
    onChange(next < 0 ? "" : String(Math.min(next, 99999)));
  }

  return (
    <div className="flex min-h-11 items-center gap-3 py-[7px] pl-4 pr-3">
      <label htmlFor={id} className="flex-1 text-[17px]">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        enterKeyHint="done"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 5))}
        onFocus={(e) => e.currentTarget.select()}
        placeholder="—"
        className="w-14 bg-transparent text-right text-[17px] tabular-nums text-text outline-none placeholder:text-faint focus:text-accent"
      />
      <div className="flex h-8 shrink-0 items-center rounded-[8px] bg-surface-2">
        <StepButton
          label={`Decrease ${label.toLowerCase()}`}
          disabled={n === null}
          onClick={() => step(-1)}
        >
          <path d="M5 10h10" />
        </StepButton>
        <span aria-hidden className="h-[18px] w-px bg-separator" />
        <StepButton label={`Increase ${label.toLowerCase()}`} onClick={() => step(1)}>
          <path d="M5 10h10M10 5v10" />
        </StepButton>
      </div>
    </div>
  );
}

function StepButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      // after: pseudo-element extends the hit area to 44px tall.
      className="relative flex h-8 w-[47px] items-center justify-center rounded-[8px] text-text transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] active:bg-separator disabled:text-faint disabled:active:bg-transparent"
    >
      <svg
        viewBox="0 0 20 20"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        aria-hidden
      >
        {children}
      </svg>
    </button>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" className="animate-spin text-muted" aria-hidden>
      <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.2" />
      <path d="M10 2.5a7.5 7.5 0 0 1 7.5 7.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
