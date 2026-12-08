"use client";

import { useMemo, useState } from "react";
import { SERVICES, type ServiceId, type StatusId } from "@/lib/constants";
import type { Show } from "@/lib/types";
import Segmented from "./Segmented";
import ServiceIcon from "./ServiceIcon";
import { ShowRow, UpNextCard, useIsClient } from "./ShowCard";
import ShowForm from "./ShowForm";
import FinishSheet from "./FinishSheet";

type StatusFilter = "current" | "finished" | "dropped" | "all";
type FinishedSort = "recent" | "stars";

const FINISHED_SORTS: { id: FinishedSort; label: string }[] = [
  { id: "recent", label: "Recent" },
  { id: "stars", label: "Top Rated" },
];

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

function todayHeading(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

/* ---------- header: date, large title, lock + add ---------- */

export function Header({ onAdd }: { onAdd?: () => void }) {
  const isClient = useIsClient();
  return (
    <header className="pb-4 pt-3">
      <div className="flex h-9 items-center justify-between gap-3">
        <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">
          {isClient ? todayHeading() : ""}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="/logout"
            aria-label="Lock"
            title="Lock"
            className="pressable flex size-9 items-center justify-center rounded-full bg-surface-2 text-muted"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-[17px]"
              fill="none"
              aria-hidden
            >
              <rect
                x="5"
                y="10.5"
                width="14"
                height="10"
                rx="2.5"
                fill="currentColor"
              />
              <path
                d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
          </a>
          {onAdd && (
            <button
              type="button"
              onClick={onAdd}
              aria-label="Add show"
              className="pressable flex size-9 items-center justify-center rounded-full bg-accent text-accent-text shadow-[0_4px_12px_color-mix(in_srgb,var(--theme-accent)_40%,transparent)]"
            >
              <svg viewBox="0 0 24 24" className="size-[18px]" aria-hidden>
                <path
                  d="M12 5v14M5 12h14"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
      </div>
      <h1 className="mt-1 text-[34px] font-bold leading-[1.15] tracking-[-0.02em]">
        Where Were We?
      </h1>
    </header>
  );
}

/* ---------- the board ---------- */

export default function ShowBoard({ shows }: { shows: Show[] }) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("current");
  const [serviceFilter, setServiceFilter] = useState<ServiceId | "all">("all");
  const [adding, setAdding] = useState(false);
  const [finishing, setFinishing] = useState<Show | null>(null);
  const [finishedSort, setFinishedSort] = useState<FinishedSort>("recent");
  // A show tapped in "Also watching" takes over the Up Next card. The pin remembers
  // which `shows` list it was made from, so it lets go on its own as soon as the
  // data refreshes after any action, and the most recent show leads again.
  const [pinned, setPinned] = useState<{ id: string; shows: Show[] } | null>(null);

  const byStatus = useMemo(() => {
    const list = shows.filter((s) => matchesStatus(s.status, statusFilter));
    // Finished tab: most recently finished first, or by stars (unrated last).
    if (statusFilter === "finished") {
      const byRecent = (a: Show, b: Show) =>
        (b.finished_on ?? "").localeCompare(a.finished_on ?? "");
      list.sort(
        finishedSort === "stars"
          ? (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byRecent(a, b)
          : byRecent,
      );
    }
    return list;
  }, [shows, statusFilter, finishedSort]);

  // Logo filter: only services that have at least one show (any status).
  const services = useMemo(
    () => SERVICES.filter((svc) => shows.some((s) => s.service === svc.id)),
    [shows],
  );
  const activeService =
    serviceFilter !== "all" && services.some((s) => s.id === serviceFilter)
      ? serviceFilter
      : "all";

  const visible =
    activeService === "all"
      ? byStatus
      : byStatus.filter((s) => s.service === activeService);

  // "Up Next" = the show tapped from the list, otherwise the most recently
  // watched current show (the list is sorted that way).
  const pinnedShow =
    statusFilter === "current" && pinned?.shows === shows
      ? (visible.find((s) => s.id === pinned.id) ?? null)
      : null;
  const upNext =
    pinnedShow ??
    (statusFilter === "current" && visible[0]?.last_watched_on ? visible[0] : null);
  const rest = upNext ? visible.filter((s) => s.id !== upNext.id) : visible;

  function bringToTop(show: Show) {
    setPinned({ id: show.id, shows });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const sectionTitle =
    statusFilter === "current"
      ? upNext
        ? "Also watching"
        : "Watching"
      : STATUS_FILTERS.find((f) => f.id === statusFilter)!.label;

  return (
    <>
      <Header onAdd={() => setAdding(true)} />

      {shows.length === 0 ? (
        <EmptyState onAdd={() => setAdding(true)} />
      ) : (
        <>
          <Segmented
            name="Filter by status"
            options={STATUS_FILTERS}
            value={statusFilter}
            onChange={setStatusFilter}
          />

          {services.length > 1 && (
            <div
              role="radiogroup"
              aria-label="Filter by service"
              className="no-scrollbar -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 py-1"
            >
              <LogoFilter
                selected={activeService === "all"}
                dimmed={false}
                label="All"
                onClick={() => setServiceFilter("all")}
              >
                <span className="flex size-10 items-center justify-center rounded-[9px] bg-surface-2 text-[13px] font-semibold text-muted">
                  All
                </span>
              </LogoFilter>
              {services.map((svc) => (
                <LogoFilter
                  key={svc.id}
                  selected={activeService === svc.id}
                  dimmed={activeService !== "all" && activeService !== svc.id}
                  label={svc.label}
                  onClick={() =>
                    setServiceFilter(activeService === svc.id ? "all" : svc.id)
                  }
                >
                  <ServiceIcon service={svc.id} size={40} />
                </LogoFilter>
              ))}
            </div>
          )}

          <div className="mt-5 space-y-7">
            {upNext && <UpNextCard key={upNext.id} show={upNext} onFinished={setFinishing} />}

            {rest.length > 0 && (
              <section>
                <div className="flex items-end justify-between gap-3 pb-1.5 pl-4">
                  <h2 className="text-[13px] font-semibold uppercase tracking-[0.04em] text-muted">
                    {sectionTitle}
                  </h2>
                  {statusFilter === "finished" && rest.length > 1 && (
                    <div className="w-[176px]">
                      <Segmented
                        name="Sort finished shows"
                        size="sm"
                        options={FINISHED_SORTS}
                        value={finishedSort}
                        onChange={setFinishedSort}
                      />
                    </div>
                  )}
                </div>
                <ul className="divide-y divide-separator overflow-hidden rounded-[14px] bg-surface [&>li]:border-separator">
                  {rest.map((show) => (
                    <li
                      key={show.id}
                      className="animate-rise ml-[74px] [&>article]:-ml-[74px]"
                    >
                      <ShowRow
                        show={show}
                        onFinished={setFinishing}
                        onSelect={statusFilter === "current" ? bringToTop : undefined}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {visible.length === 0 && (
              <div className="rounded-[14px] bg-surface px-6 py-10 text-center">
                <p className="text-[17px] font-semibold">Nothing here</p>
                <p className="mt-1 text-[15px] text-muted">
                  No shows match these filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("all");
                    setServiceFilter("all");
                  }}
                  className="mt-3 min-h-11 px-4 text-[17px] text-accent"
                >
                  Show everything
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {adding && <ShowForm mode="add" onClose={() => setAdding(false)} />}
      {finishing && <FinishSheet show={finishing} onClose={() => setFinishing(null)} />}
    </>
  );
}

function LogoFilter({
  selected,
  dimmed,
  label,
  onClick,
  children,
}: {
  selected: boolean;
  dimmed: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-label={label}
      onClick={onClick}
      className="pressable flex shrink-0 flex-col items-center gap-1.5"
    >
      <span
        className={`rounded-[12px] p-[2px] ring-2 transition-all duration-200 ${
          selected ? "ring-accent" : "ring-transparent"
        } ${dimmed ? "opacity-40" : ""}`}
      >
        {children}
      </span>
      <span
        className={`max-w-[56px] truncate text-[11px] ${selected ? "font-semibold text-text" : "text-muted"}`}
      >
        {label}
      </span>
    </button>
  );
}

function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex animate-rise flex-col items-center px-6 pb-10 pt-16 text-center">
      <div className="relative h-[92px] w-[170px]" aria-hidden>
        <span className="absolute left-0 top-4 -rotate-12">
          <ServiceIcon service="netflix" size={64} />
        </span>
        <span className="absolute left-[53px] top-0 z-10 drop-shadow-xl">
          <ServiceIcon service="disney" size={64} />
        </span>
        <span className="absolute right-0 top-4 rotate-12">
          <ServiceIcon service="crave" size={64} />
        </span>
      </div>
      <h2 className="mt-8 text-[22px] font-bold tracking-[-0.01em]">
        Nothing on the go
      </h2>
      <p className="mt-2 max-w-[300px] text-[15px] leading-[1.45] text-muted">
        Add the shows you&apos;re in the middle of. Next time, you&apos;ll know
        exactly where you were.
      </p>
      <button
        type="button"
        onClick={onAdd}
        className="pressable mt-7 h-[50px] rounded-[14px] bg-accent px-8 text-[17px] font-semibold text-accent-text"
      >
        Add a Show
      </button>
    </div>
  );
}
