// Server-only: shared-passcode session helpers.
// Uses Web Crypto so it works in the proxy as well as in server code.
import { cookies } from "next/headers";

export const SESSION_COOKIE = "www_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 365; // 1 year, in seconds

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Constant-time-ish string comparison (no early exit on first mismatch). */
export function safeEqual(a: string, b: string): boolean {
  const len = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

function passcode(): string | null {
  const p = process.env.APP_PASSCODE;
  return p && p.length > 0 ? p : null;
}

/**
 * The cookie value a logged-in browser should carry. Derived from the
 * passcode, so changing APP_PASSCODE logs everyone out.
 * Throws if APP_PASSCODE is not configured.
 */
export async function expectedToken(): Promise<string> {
  const p = passcode();
  if (!p) throw new Error("APP_PASSCODE is not set");
  return sha256Hex(`where-were-we:${p}`);
}

/** Validate a raw cookie value (usable from proxy.ts with request.cookies). */
export async function isValidToken(
  value: string | undefined | null,
): Promise<boolean> {
  if (!value || !passcode()) return false;
  return safeEqual(value, await expectedToken());
}

/** Check a submitted passcode against APP_PASSCODE. */
export function checkPasscode(attempt: string): boolean {
  const p = passcode();
  if (!p) return false;
  return safeEqual(attempt, p);
}

/** True when the current request carries a valid session cookie. */
export async function isAuthed(): Promise<boolean> {
  const store = await cookies();
  return isValidToken(store.get(SESSION_COOKIE)?.value);
}
