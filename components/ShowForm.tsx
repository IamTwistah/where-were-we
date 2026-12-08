"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { createShow, deleteShow, updateShow } from "@/app/actions";
import { DAYS, SERVICES, SHOW_TYPES, STATUSES } from "@/lib/constants";
import type { ActionResult, Show } from "@/lib/types";

type Props =
  | { mode: "add"; show?: undefined; onClose: () => void }
  | { mode: "edit"; show: Show; onClose: () => void };

const inputClass =
  "min-h-11 w-full rounded-xl border border-border bg-surface px-3 py-2 text-base text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/25";

export default function ShowForm({ mode, show, onClose }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const titleId = useId();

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

  return (
    <div
      className="fixed inset-0 z-50 flex animate-fade-in items-end justify-center bg-black/40 sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isPending) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="max-h-[92dvh] w-full max-w-[520px] animate-sheet-up overflow-y-auto rounded-t-3xl bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl"
      >
        <div
          aria-hidden
          className="mx-auto -mt-2 mb-3 h-1.5 w-10 rounded-full bg-border sm:hidden"
        />
        <h2 id={titleId} className="text-xl font-bold">
          {mode === "add" ? "Add a show" : "Edit show"}
        </h2>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <Field label="Service">
            <select
              name="service"
              required
              defaultValue={show?.service ?? ""}
              className={inputClass}
            >
              <option value="" disabled>
                Pick a service…
              </option>
              {SERVICES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Title">
            <input
              name="title"
              type="text"
              required
              maxLength={200}
              autoFocus={mode === "add"}
              autoComplete="off"
              defaultValue={show?.title ?? ""}
              placeholder="e.g. The Bear"
              className={inputClass}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <select
                name="type"
                defaultValue={show?.type ?? "series"}
                className={inputClass}
              >
                {SHOW_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Status">
              <select
                name="status"
                defaultValue={show?.status ?? "watching"}
                className={inputClass}
              >
                {STATUSES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Season">
              <input
                name="season"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                defaultValue={show?.season ?? ""}
                placeholder="—"
                className={inputClass}
              />
            </Field>
            <Field label="Episode">
              <input
                name="episode"
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                defaultValue={show?.episode ?? ""}
                placeholder="—"
                className={inputClass}
              />
            </Field>
          </div>

          <Field label="New episodes on">
            <select
              name="release_day"
              defaultValue={show?.release_day ?? ""}
              className={inputClass}
            >
              <option value="">—</option>
              {DAYS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </Field>

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isPending}
              className="min-h-12 flex-1 rounded-xl border border-border bg-surface-soft px-4 font-semibold disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="min-h-12 flex-[2] rounded-xl bg-accent px-4 font-semibold text-accent-text disabled:opacity-60"
            >
              {isPending && busy === "save" ? "Saving…" : "Save"}
            </button>
          </div>

          {mode === "edit" && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className="min-h-11 w-full rounded-xl text-sm font-medium text-danger hover:bg-danger/5 disabled:opacity-60"
            >
              {isPending && busy === "delete" ? "Deleting…" : "Delete show"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-muted">{label}</span>
      {children}
    </label>
  );
}
