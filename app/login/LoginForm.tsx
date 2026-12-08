"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

// `attempt` counts failed tries so the error re-shakes every time.
type FormState = LoginState & { attempt: number };

const initialState: FormState = { error: null, attempt: 0 };

async function loginAction(prev: FormState, formData: FormData): Promise<FormState> {
  const result = await login({ error: prev.error }, formData);
  return { ...result, attempt: prev.attempt + 1 };
}

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <style>{`
        @keyframes www-shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(5px); }
          60% { transform: translateX(-3px); }
          80% { transform: translateX(2px); }
        }
      `}</style>
      <label htmlFor="passcode" className="sr-only">
        Passcode
      </label>
      <input
        key={state.error ? `err-${state.attempt}` : "passcode"}
        id="passcode"
        name="passcode"
        type="password"
        autoComplete="current-password"
        enterKeyHint="go"
        placeholder="Passcode"
        required
        autoFocus
        className={`h-[50px] w-full rounded-[12px] bg-surface px-4 text-center text-[17px] tracking-[0.25em] text-text outline-none transition-shadow placeholder:tracking-normal placeholder:text-faint focus:ring-2 focus:ring-accent/40 ${
          state.error ? "animate-[www-shake_420ms_ease-in-out] ring-2 ring-danger/50" : ""
        }`}
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? "login-error" : undefined}
      />
      <button
        type="submit"
        disabled={pending}
        className="pressable mt-1 flex h-[50px] w-full items-center justify-center rounded-[14px] bg-accent px-4 text-[17px] font-semibold text-accent-text disabled:opacity-60"
      >
        {pending ? "Checking…" : "Continue"}
      </button>
      <p
        id="login-error"
        role="alert"
        key={state.attempt}
        className={`min-h-5 text-center text-[15px] text-danger ${
          state.error ? "animate-[www-shake_420ms_ease-in-out]" : ""
        }`}
      >
        {state.error}
      </p>
    </form>
  );
}
