import { Suspense } from "react";
import { connection } from "next/server";
import { listShows } from "@/lib/shows";
import ShowBoard from "@/components/ShowBoard";
import type { Show } from "@/lib/types";

// Note: this app has Cache Components enabled, where `export const dynamic`
// is not allowed. Instead the show list renders inside <Suspense> and calls
// `connection()`, so it's always fetched fresh per request.

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[640px] flex-1 px-4 pb-16 pt-5">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Where Were We?</h1>
          <p className="text-sm text-muted">Our shows, and where we left off.</p>
        </div>
        <a
          href="/logout"
          className="inline-flex min-h-11 items-center rounded-full px-3 text-sm text-muted hover:bg-surface-soft"
        >
          Lock
        </a>
      </header>

      <Suspense fallback={<BoardLoading />}>
        <Shows />
      </Suspense>
    </main>
  );
}

async function Shows() {
  await connection();

  let shows: Show[];
  try {
    shows = await listShows();
  } catch (err) {
    console.error("listShows failed", err);
    return (
      <div
        role="alert"
        className="rounded-2xl border border-danger/30 bg-surface p-5 text-center"
      >
        <p className="font-semibold text-danger">
          Hmm, we couldn&apos;t load your shows.
        </p>
        <p className="mt-1 text-sm text-muted">
          Check your connection and try refreshing the page.
        </p>
      </div>
    );
  }

  return <ShowBoard shows={shows} />;
}

function BoardLoading() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading shows">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-32 animate-pulse rounded-2xl border border-border bg-surface"
        />
      ))}
    </div>
  );
}
