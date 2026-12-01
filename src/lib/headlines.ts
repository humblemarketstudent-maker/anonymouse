import type { Headline } from "@/data/official-bot-news";

const CLIENT_WAIT_MS = 4500;

function asHeadline(item: unknown): Headline | null {
  if (!item || typeof item !== "object") return null;
  const record = item as Record<string, unknown>;
  const title = typeof record.title === "string" ? record.title : "";
  const link = typeof record.link === "string" ? record.link : "";
  const source = typeof record.source === "string" ? record.source : "";
  const publishedRaw = record.publishedAt;
  const publishedAt = typeof publishedRaw === "number" ? publishedRaw : typeof publishedRaw === "string" ? Date.parse(publishedRaw) : Number.NaN;
  const tags = Array.isArray(record.tags) ? record.tags.filter((tag): tag is string => typeof tag === "string") : [];
  if (!title || !link || !source || !Number.isFinite(publishedAt)) return null;
  return { title, link, source, publishedAt, tags };
}

/** Accepts the auth API payload. Anything else becomes an empty list. */
export function headlinesFromPayload(payload: unknown): Headline[] {
  if (!payload || typeof payload !== "object" || !("items" in payload)) return [];
  const items = (payload as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  const headlines: Headline[] = [];
  for (const item of items) {
    const headline = asHeadline(item);
    if (!headline) continue;
    headlines.push(headline);
    if (headlines.length >= 80) break;
  }
  return headlines;
}

/**
 * Read-only headline cache. Failures, timeouts, and odd payloads return [].
 * Callers keep the scripted bot lines and do not surface an error.
 */
export async function fetchHeadlines(base: string, fetchImpl: typeof fetch = fetch, timeoutMs = CLIENT_WAIT_MS): Promise<Headline[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(`${base.replace(/\/+$/, "")}/api/auth/news`, {
      method: "GET",
      headers: { accept: "application/json" },
      signal: controller.signal,
    });
    if (!response.ok) return [];
    return headlinesFromPayload(await response.json());
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}
