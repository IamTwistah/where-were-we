"use client";

import { useMemo, useState } from "react";
import { SERVICES, type ServiceId, type StatusId } from "@/lib/constants";
import type { Show } from "@/lib/types";
import ShowCard from "./ShowCard";
import ShowForm from "./ShowForm";

type StatusFilter = "current" | "finished" | "dropped" | "all";

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "current", label: "Watching" },
  { id: "finished", label: "Finished" },
  { id: "dropped", label: "Dropped" },
  { id: "all", label: "All" },
];

function matchesStatus(status: StatusId, filter: StatusFilter): boolean {
  if (filter === "all") return true;
  if (filter === "current") return status === "watching" || status === "paused";
  return status === filter;
}

export default function ShowBoard({ shows }: { shows: Show[] }) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("current");
  const [serviceFilter, setServiceFilter] = useState<ServiceId | "all">("all");
  const [adding, setAdding] = useState(false);

  const byStatus = useMemo(
    () => shows.filter((s) => matchesStatus(s.status, statusFilter)),
    [shows, statusFilter],
  );

  // Service chips: only services that have at least one show (any status).
  const serviceChips = useMemo(
    () =>
      SERVICES.filter((svc) => shows.some((s) => s.service === svc.id)).map(
        (svc) => ({
          ...svc,
          count: byStatus.filter((s) => s.service === svc.id).length,
        }),
      ),
    [shows, byStatus],
  );

  // If the selected service no longer has any shows, fall back to "All".
  const activeService =
    serviceFilter !== "all" && serviceChips.some((c) => c.id === serviceFilter)
      ? serviceFilter
      : "all";

  const visible =
    activeService === "all"
      ? byStatus
      : byStatus.filter((s) => s.service === activeService);

  const addButton = (
    <button
      type="button"
      onClick={() => setAdding(true)}
      className="min-h-12 w-full rounded-2xl bg-accent px-5 text-base font-semibold text-accent-text shadow-sm active:scale-[0.99]"
    >
      + Add show
    </button>
  );

  return (
    <div>
      {addButton}

      {shows.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-surface p-8 text-center">
          <p className="text-4xl" aria-hidden>
            ☕
          </p>
          <p className="mt-2 text-lg font-semibold">Nothing here yet!</p>
          <p className="mt-1 text-muted">
            Add the show you&apos;re in the middle of, so next time you&apos;ll
            know exactly where you were.
          </p>
        </div>
      ) : (
        <>
          <div
            className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1"
            role="group"
            aria-label="Filter by status"
          >
            {STATUS_FILTERS.map((f) => (
              <Chip
                key={f.id}
                selected={statusFilter === f.id}
                onClick={() => setStatusFilter(f.id)}
                label={f.label}
                count={shows.filter((s) => matchesStatus(s.status, f.id)).length}
              />
            ))}
          </div>

          {serviceChips.length > 1 && (
            <div
              className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1"
              role="group"
              aria-label="Filter by service"
            >
              <Chip
                selected={activeService === "all"}
                onClick={() => setServiceFilter("all")}
                label="All services"
                count={byStatus.length}
              />
              {serviceChips.map((svc) => (
                <Chip
                  key={svc.id}
                  selected={activeService === svc.id}
                  onClick={() => setServiceFilter(svc.id)}
                  label={svc.label}
                  count={svc.count}
                  dotColor={svc.color}
                />
              ))}
            </div>
          )}

          {visible.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-border bg-surface p-6 text-center">
              <p className="font-semibold">Nothing matches these filters.</p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setServiceFilter("all");
                }}
                className="mt-2 min-h-11 rounded-full px-4 text-accent underline underline-offset-2"
              >
                Show everything
              </button>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {visible.map((show) => (
                <li key={show.id}>
                  <ShowCard show={show} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {adding && <ShowForm mode="add" onClose={() => setAdding(false)} />}
    </div>
  );
}

function Chip({
  selected,
  onClick,
  label,
  count,
  dotColor,
}: {
  selected: boolean;
  onClick: () => void;
  label: string;
  count?: number;
  dotColor?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors ${
        selected
          ? "border-accent bg-accent text-accent-text"
          : "border-border bg-surface text-text hover:bg-surface-soft"
      }`}
    >
      {dotColor && (
        <span
          aria-hidden
          className="inline-block size-2.5 rounded-full ring-1 ring-white/70"
          style={{ backgroundColor: dotColor }}
        />
      )}
      {label}
      {count !== undefined && (
        <span className={selected ? "opacity-85" : "text-muted"}>{count}</span>
      )}
    </button>
  );
}
