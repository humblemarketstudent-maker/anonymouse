import { FEEDS, parseFeed, type FeedSource, type PublicNewsItem } from "./feeds.ts";

const DEFAULT_CACHE_MS = 45 * 60 * 1000;
const MIN_CACHE_MS = 30 * 60 * 1000;
const MAX_CACHE_MS = 60 * 60 * 1000;
const DEFAULT_TIMEOUT_MS = 3500;
const EMPTY_TTL_MS = 2 * 60 * 1000;

export interface NewsServiceDeps {
  fetchImpl?: typeof fetch;
  now?: () => number;
  cacheMs?: number;
  timeoutMs?: number;
  feeds?: readonly FeedSource[];
}

export interface NewsService {
  load(): Promise<PublicNewsItem[]>;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

function num(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/** Optional. Defaults keep a 45 minute cache and a 3.5 second feed timeout. No API key. */
export function newsTiming(env: NodeJS.ProcessEnv = process.env): { cacheMs: number; timeoutMs: number } {
  return {
    cacheMs: clamp(num(env.NEWS_CACHE_MS, DEFAULT_CACHE_MS), MIN_CACHE_MS, MAX_CACHE_MS),
    timeoutMs: clamp(num(env.NEWS_FETCH_TIMEOUT_MS, DEFAULT_TIMEOUT_MS), 500, 8000),
  };
}

async function fetchFeed(feed: FeedSource, timeoutMs: number, fetchImpl: typeof fetch, now: number): Promise<PublicNewsItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(feed.url, {
      signal: controller.signal,
      headers: {
        accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, */*",
        "user-agent": "anonymouse-news/1.0 (+https://anonymouse.lol)",
      },
    });
    if (!response.ok) return [];
    const text = await response.text();
    return parseFeed(text, feed, now);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/** One story from each feed, then a second, so a busy wire cannot crowd out the others. */
function mixFeeds(groups: PublicNewsItem[][]): PublicNewsItem[] {
  const seen = new Set<string>();
  const lists = groups.map((items) =>
    items.filter((item) => {
      if (seen.has(item.link)) return false;
      seen.add(item.link);
      return true;
    }),
  );
  const out: PublicNewsItem[] = [];
  const depth = lists.reduce((max, list) => Math.max(max, list.length), 0);
  for (let index = 0; index < depth && out.length < 60; index += 1) {
    for (const list of lists) {
      const item = list[index];
      if (!item) continue;
      out.push(item);
      if (out.length >= 60) break;
    }
  }
  return out;
}

export function createNewsService(deps: NewsServiceDeps = {}): NewsService {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now ?? (() => Date.now());
  const cacheMs = deps.cacheMs ?? newsTiming().cacheMs;
  const timeoutMs = deps.timeoutMs ?? newsTiming().timeoutMs;
  const feeds = deps.feeds ?? FEEDS;
  let cache: { at: number; items: PublicNewsItem[] } | null = null;
  let pending: Promise<PublicNewsItem[]> | null = null;

  async function pull(at: number): Promise<PublicNewsItem[]> {
    const settled = await Promise.allSettled(feeds.map((feed) => fetchFeed(feed, timeoutMs, fetchImpl, at)));
    const items = mixFeeds(settled.map((result) => (result.status === "fulfilled" ? result.value : [])));
    if (items.length > 0) {
      cache = { at, items };
      return items;
    }
    if (cache && cache.items.length > 0) return cache.items;
    cache = { at: at - cacheMs + EMPTY_TTL_MS, items: [] };
    return [];
  }

  return {
    async load() {
      const at = now();
      if (cache && at - cache.at < cacheMs) return cache.items;
      if (!pending) {
        pending = pull(at).finally(() => {
          pending = null;
        });
      }
      return pending;
    },
  };
}
