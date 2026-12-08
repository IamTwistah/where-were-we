"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { rateShow, unfinishShow } from "@/app/actions";
import { REVIEW_MAX } from "@/lib/constants";
import type { Show } from "@/lib/types";
import ServiceIcon from "./ServiceIcon";
import StarRating from "./StarRating";

/** The note box with a live character counter. Shared with the edit sheet. */
export function ReviewBox({
  value,
  onChange,
  name,
}: {
  value: string;
  onChange: (v: string) => void;
  name?: string;
}) {
  const left = REVIEW_MAX - value.length;
  return (
    <div className="relative">
      <textarea
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, REVIEW_MAX))}
        maxLength={REVIEW_MAX}
        rows={4}
        placeholder="How did you feel about it?"
        aria-label="Your note"
        className="block w-full resize-none bg-transparent px-4 pb-7 pt-3 text-[17px] leading-snug text-text outline-none placeholder:text-faint"
      />
      <span
        aria-live="polite"
        className={`pointer-events-none absolute bottom-2 right-3 text-[12px] tabular-nums ${
          left <= 20 ? "text-stale" : "text-faint"
        }`}
      >
        {value.length}/{REVIEW_MAX}
      </span>
    </div>
  );
}

/** Opens right after a show is marked finished: rate it and leave a note. */
export default function FinishSheet({ show, onClose }: { show: Show; onClose: () => void }) {
  const [rating, setRating] = useState<number | null>(show.rating);
  const [review, setReview] = useState(show.review ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"save" | "undo" | null>(null);
  const titleId = useId();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  function run(which: "save" | "undo") {
    setError(null);
    setBusy(which);
    startTransition(async () => {
      try {
        const result =
          which === "save" ? await rateShow(show.id, rating, review) : await unfinishShow(show.id);
        if (result.ok) onClose();
        else setError(result.error);
      } catch {
        setError("Couldn't save that. Check your connection and try again.");
      }
    });
  }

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
        className="flex max-h-[94dvh] w-full animate-sheet-up flex-col overflow-hidden rounded-t-[14px] bg-background text-text ring-1 ring-separator sm:max-w-[480px] sm:rounded-[14px] sm:shadow-2xl"
      >
        <header className="shrink-0 bg-background">
          <div aria-hidden className="flex justify-center pt-[6px] sm:hidden">
            <span className="h-[5px] w-9 rounded-full bg-faint/60" />
          </div>
          <div className="grid h-[52px] grid-cols-[1fr_auto_1fr] items-center px-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="pressable justify-self-start rounded-lg px-2 py-2 text-[17px] text-accent disabled:opacity-50"
            >
              Skip
            </button>
            <span className="text-[17px] font-semibold">Finished</span>
            <button
              type="button"
              onClick={() => run("save")}
              disabled={isPending}
              className="pressable justify-self-end rounded-lg px-2 py-2 text-[17px] font-semibold text-accent disabled:text-faint"
            >
              {isPending && busy === "save" ? "Saving…" : "Save"}
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <div className="flex flex-col items-center pt-4 text-center">
            <ServiceIcon service={show.service} size={72} className="animate-pop" />
            <h2 id={titleId} className="mt-4 text-[22px] font-bold leading-tight tracking-[-0.01em]">
              You finished {show.title}
            </h2>
            <p className="mt-1 text-[15px] text-muted">How was it?</p>
          </div>

          <div className="mt-5">
            <StarRating value={rating} onChange={setRating} />
          </div>

          <div className="mt-6 overflow-hidden rounded-[10px] bg-surface">
            <ReviewBox value={review} onChange={setReview} />
          </div>

          {error && (
            <p role="alert" className="mt-3 px-1 text-[13px] text-danger">
              {error}
            </p>
          )}

          <p className="mt-6 text-center text-[13px] text-muted">
            Not finished yet?{" "}
            <button
              type="button"
              onClick={() => run("undo")}
              disabled={isPending}
              className="min-h-11 px-1 font-medium text-accent disabled:opacity-50"
            >
              {isPending && busy === "undo" ? "Undoing…" : "Undo"}
            </button>
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
