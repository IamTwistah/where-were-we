import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Where Were We?",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-background pb-[max(24px,env(safe-area-inset-bottom))] pl-[max(24px,env(safe-area-inset-left))] pr-[max(24px,env(safe-area-inset-right))] pt-[max(24px,env(safe-area-inset-top))] font-sans text-text">
      <div className="flex w-full max-w-[340px] animate-rise flex-col items-center text-center">
        <AppIcon />
        <h1 className="mt-7 text-[34px] font-bold leading-[1.1] tracking-[-0.02em]">
          Where Were We?
        </h1>
        <p className="mt-2.5 text-[17px] leading-snug text-muted">
          Pick up right where you left off.
        </p>
        <div className="mt-10 w-full">
          <LoginForm />
        </div>
      </div>
    </main>
  );
}

/** The app's icon (matches app/icon.svg). */
function AppIcon() {
  return (
    <div
      aria-hidden
      className="flex size-[88px] items-center justify-center rounded-[22%]"
      style={{
        background:
          "linear-gradient(150deg, color-mix(in oklab, var(--theme-accent) 82%, white) 0%, var(--theme-accent) 45%, color-mix(in oklab, var(--theme-accent) 68%, black) 100%)",
        boxShadow:
          "0 12px 28px -10px color-mix(in srgb, var(--theme-accent) 65%, transparent), inset 0 1px 0 color-mix(in srgb, var(--theme-accent-text) 30%, transparent)",
      }}
    >
      {/* Same mark as the home-screen icon: a play button inside a 3/4 progress ring. */}
      <svg viewBox="0 0 1024 1024" width="58" height="58">
        <circle cx="512" cy="512" r="300" fill="none" stroke="var(--theme-accent-text)" strokeOpacity=".3" strokeWidth="64" />
        <circle cx="512" cy="512" r="300" fill="none" stroke="var(--theme-accent-text)" strokeWidth="64" strokeLinecap="round" strokeDasharray="1414 1885" transform="rotate(-90 512 512)" />
        <path d="M452 392 L452 632 L648 512 Z" fill="var(--theme-accent-text)" stroke="var(--theme-accent-text)" strokeWidth="40" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
