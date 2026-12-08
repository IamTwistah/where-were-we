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

/** The app's icon: a bookmark with a play triangle cut out of it. */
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
      <svg viewBox="0 0 24 24" width="46" height="46">
        <defs>
          <mask id="www-icon-cut">
            <rect width="24" height="24" fill="white" />
            <path d="M10.2 7.6v5.8a.5.5 0 0 0 .76.43l4.6-2.9a.5.5 0 0 0 0-.85l-4.6-2.9a.5.5 0 0 0-.76.42z" fill="black" />
          </mask>
        </defs>
        <path
          d="M7 2.75h10A1.75 1.75 0 0 1 18.75 4.5v16.1a.6.6 0 0 1-.93.5L12 17.2l-5.82 3.9a.6.6 0 0 1-.93-.5V4.5A1.75 1.75 0 0 1 7 2.75z"
          fill="var(--theme-accent-text)"
          mask="url(#www-icon-cut)"
        />
      </svg>
    </div>
  );
}
