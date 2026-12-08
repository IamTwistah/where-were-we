import { Suspense } from "react";
import { connection } from "next/server";
import { listShows } from "@/lib/shows";
import ShowBoard, { Header } from "@/components/ShowBoard";
import type { Show } from "@/lib/types";

// Note: this app has Cache Components enabled, where `export const dynamic`
// is not allowed. Instead the show list renders inside <Suspense> and calls
// `connection()`, so it's always fetched fresh per request.

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[640px] flex-1 px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[env(safe-area-inset-top)]">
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
      <>
        <Header />
        <div role="alert" className="mt-4 rounded-[14px] bg-surface px-6 py-8 text-center">
          <p className="text-[17px] font-semibold">Couldn&apos;t load your shows</p>
          <p className="mt-1 text-[15px] text-muted">Check your connection and pull to refresh.</p>
        </div>
      </>
    );
  }

  return <ShowBoard shows={shows} />;
}

function BoardLoading() {
  return (
    <div aria-busy="true" aria-label="Loading shows">
      <Header />
      <div className="h-9 animate-pulse rounded-[9px] bg-surface-2" />
      <div className="mt-5 h-[260px] animate-pulse rounded-[22px] bg-surface" />
      <div className="mt-7 h-[204px] animate-pulse rounded-[14px] bg-surface" />
    </div>
  );
}
