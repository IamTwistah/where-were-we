"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const initialState: LoginState = { error: null };

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <label htmlFor="passcode" className="sr-only">
        Passcode
      </label>
      <input
        id="passcode"
        name="passcode"
        type="password"
        autoComplete="current-password"
        placeholder="Passcode"
        required
        autoFocus
        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-base outline-none focus:ring-2 focus:ring-accent"
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? "login-error" : undefined}
      />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-opacity disabled:opacity-60"
      >
        {pending ? "Checking…" : "Let us in"}
      </button>
      {state.error && (
        <p id="login-error" role="alert" className="text-center text-sm text-muted">
          {state.error}
        </p>
      )}
    </form>
  );
}
