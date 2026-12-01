import { createLocalBackend, type LocalOptions } from "@/backend/local";
import { createHybridBackend, type HybridOptions } from "@/backend/hybrid";
import { sharedModeration } from "@/lib/moderation-runtime";
import { fetchHeadlines } from "@/lib/headlines";
import type { Backend } from "@/backend/types";

/**
 * Swap point for a hosted backend.
 * Rooms, Match, MSG, friends, taps, and profile completion stay on the
 * local backend. Official directory rooms live in that store, with official bots posting in them.
 * When `VITE_AUTH_API_BASE` is set at build time, email OTP goes to the auth API
 * and official bots may quote headlines from `GET /api/auth/news`.
 * When it is unset, the demo code is 000000 and bots stay on scripted lines.
 * No headline request is made. The email is never copied onto the public snapshot.
 * The You page reads it from `ownContact()` on this device only.
 * Do not import a vendor SDK from components — keep it behind the adapter.
 */
export function liveAuthFrom(authApiBase: string | undefined): boolean {
  return Boolean(authApiBase?.trim());
}

export function createBackend(authApiBase: string | undefined, options?: HybridOptions): Backend {
  const base = authApiBase?.trim() ?? "";
  if (!base) return createLocalBackend(options);
  const fetchImpl = options?.fetchImpl ?? fetch;
  return createHybridBackend(base, {
    ...options,
    loadHeadlines: options?.loadHeadlines ?? (() => fetchHeadlines(base, fetchImpl)),
  });
}

const moderation = sharedModeration();
const localOptions: LocalOptions = { journal: moderation.journal, rate: moderation.rate };
const authApiBase = import.meta.env.VITE_AUTH_API_BASE;

export const liveAuth = liveAuthFrom(authApiBase);
export const backend = createBackend(authApiBase, localOptions);

export { DEMO_OTP } from "@/backend/types";
