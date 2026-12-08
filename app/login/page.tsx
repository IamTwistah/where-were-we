import type { Metadata } from "next";
import LoginForm from "./LoginForm";

export const metadata: Metadata = {
  title: "Where Were We?",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-sm">
        <h1 className="text-center text-2xl font-bold">Where Were We?</h1>
        <p className="mb-6 mt-1 text-center text-sm text-muted">
          Grab the remote. Say the magic word.
        </p>
        <LoginForm />
      </div>
    </main>
  );
}
