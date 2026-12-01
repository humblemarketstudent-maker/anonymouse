import { describe, expect, it } from "vitest";
import { createLocalBackend, type Kv } from "@/backend/local";
import { createBackend } from "@/backend";
import { MESSAGE_TTL_MS } from "@/backend/types";
import { dailyPostQuota, hkDayKey, hkDayStart, HK_DAY_MS, planOfficialBotPosts } from "@/data/official-bot-activity";
import {
  NEWS_REACTIONS,
  URL_REPEAT_LIMIT,
  allowHeadlineUrl,
  newsReaction,
  roomsForHeadline,
  type Headline,
} from "@/data/official-bot-news";
import { OFFICIAL_BOTS } from "@/data/official-bots";
import { OFFICIAL_ROOMS } from "@/data/official-rooms";
import { contactViolation } from "@/lib/contact";
import { headlinesFromPayload } from "@/lib/headlines";
import { sanitizeNewsUrl } from "@/lib/news-url";

const NOW = Date.parse("2026-06-15T06:00:00Z");
const PUBLISHED = NOW - 4 * 24 * 60 * 60 * 1000;

function memory(): Kv {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

function flush() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

const HEADLINES: Headline[] = [
  {
    title: "Premier League title race tightens after a late winner",
    link: "https://www.bbc.co.uk/sport/football/title-race?utm_source=rss",
    source: "BBC Sport",
    publishedAt: PUBLISHED,
    tags: ["soccer"],
  },
  {
    title: "Fed holds rates and signals patience",
    link: "https://www.reuters.com/markets/fed-holds?utm_medium=rss&id=9",
    source: "Reuters",
    publishedAt: PUBLISHED,
    tags: ["markets"],
  },
  {
    title: "Company plans job cuts across the trading floor",
    link: "https://www.bbc.co.uk/news/business/job-cuts",
    source: "BBC News",
    publishedAt: PUBLISHED,
    tags: ["layoffs", "business"],
  },
  {
    title: "Marathon field chases a city record",
    link: "https://www.bbc.co.uk/sport/marathon-record",
    source: "BBC News",
    publishedAt: PUBLISHED,
    tags: ["fitness"],
  },
  {
    title: "Airline drops a route and travelers reroute",
    link: "https://www.nytimes.com/2026/06/14/travel/airline-route.html",
    source: "The New York Times",
    publishedAt: PUBLISHED,
    tags: ["travel"],
  },
  {
    title: "Home prices cool as mortgage rates stay high",
    link: "https://www.nytimes.com/2026/06/14/realestate/home-prices.html",
    source: "The New York Times",
    publishedAt: PUBLISHED,
    tags: ["realestate"],
  },
  {
    title: "Bitcoin swings as traders cut leverage",
    link: "https://cointelegraph.com/news/bitcoin-swings",
    source: "Cointelegraph",
    publishedAt: PUBLISHED,
    tags: ["crypto"],
  },
  {
    title: "Nightclub opening draws a line down the block",
    link: "https://www.nytimes.com/2026/06/14/style/nightclub-opening.html",
    source: "The New York Times",
    publishedAt: PUBLISHED,
    tags: ["nightlife"],
  },
  {
    title: "Central bank holds rates through a quiet session",
    link: "https://www.reuters.com/markets/id2125550199?utm_source=rss",
    source: "Reuters",
    publishedAt: PUBLISHED,
    tags: ["markets"],
  },
  {
    title: "write tape@example.com tonight",
    link: "https://www.bbc.co.uk/news/business/do-not-post",
    source: "BBC News",
    publishedAt: PUBLISHED,
    tags: ["business"],
  },
  {
    title: "This link is not a headline",
    link: "javascript:alert(1)",
    source: "BBC News",
    publishedAt: PUBLISHED,
    tags: ["markets"],
  },
];

describe("headline rooms and links", () => {
  it("maps topics onto official rooms and keeps every reaction free of contact details", () => {
    expect(roomsForHeadline({ title: "Premier League title race tightens", tags: ["sports"] })).toEqual(["dir_09", "dir_35"]);
    expect(roomsForHeadline({ title: "Fed holds rates", tags: [] })).toEqual(
      expect.arrayContaining(["dir_02", "dir_16"]),
    );
    expect(roomsForHeadline({ title: "Job cuts at a bank", tags: ["business"] })).toEqual(
      expect.arrayContaining(["dir_01", "dir_18"]),
    );
    expect(roomsForHeadline({ title: "The weather is grey", tags: [] })).toEqual([]);
    for (const id of roomsForHeadline({ title: "Bitcoin swings", tags: ["crypto"] })) {
      expect(OFFICIAL_ROOMS.some((room) => room.id === id)).toBe(true);
    }
    expect(NEWS_REACTIONS.length).toBeGreaterThanOrEqual(10);
    for (const line of NEWS_REACTIONS) {
      expect(line.includes("@")).toBe(false);
      expect(contactViolation(line)).toBeNull();
    }
    for (const bot of OFFICIAL_BOTS) {
      const line = newsReaction(bot, "2026-06-15", 1);
      expect(NEWS_REACTIONS).toContain(line);
      expect(line.includes("@")).toBe(false);
      expect(contactViolation(line)).toBeNull();
    }
  });

  it("keeps http(s) article links intact and refuses anything else", () => {
    expect(sanitizeNewsUrl("https://www.reuters.com/markets/fed-holds?utm_medium=rss&id=9")).toBe(
      "https://www.reuters.com/markets/fed-holds?id=9",
    );
    expect(sanitizeNewsUrl("https://www.bbc.co.uk/news/business/fed-holds?at_medium=RSS&at_campaign=rss&id=9")).toBe(
      "https://www.bbc.co.uk/news/business/fed-holds?id=9",
    );
    expect(sanitizeNewsUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeNewsUrl("https://user:pass@example.com/story")).toBeNull();
    expect(sanitizeNewsUrl("https://t.me/nightowl")).toBeNull();
    expect(sanitizeNewsUrl("http://example.com/story")).toBe("http://example.com/story");
    const article = "https://www.reuters.com/markets/id2125550199";
    expect(contactViolation(article)).toBe("phone");
    expect(allowHeadlineUrl(`${article}?utm_source=rss`)).toBe(article);
    expect(allowHeadlineUrl("https://t.me/nightowl")).toBeNull();
    expect(allowHeadlineUrl("https://example.com/212-555-0199")).toBeNull();
  });

  it("replaces line slots without raising the daily cap, repeating a URL, or leaving the bot's rooms", () => {
    const planned = planOfficialBotPosts(NOW, HEADLINES);
    const scripted = planOfficialBotPosts(NOW);
    expect(planned.length).toBe(scripted.length);
    const news = planned.filter((post) => post.news);
    expect(news.length).toBeGreaterThan(0);
    expect(news.some((post) => post.news?.url === "https://www.reuters.com/markets/id2125550199")).toBe(true);
    const allowed = new Set([
      "https://www.bbc.co.uk/sport/football/title-race",
      "https://www.reuters.com/markets/fed-holds?id=9",
      "https://www.bbc.co.uk/news/business/job-cuts",
      "https://www.bbc.co.uk/sport/marathon-record",
      "https://www.nytimes.com/2026/06/14/travel/airline-route.html",
      "https://www.nytimes.com/2026/06/14/realestate/home-prices.html",
      "https://cointelegraph.com/news/bitcoin-swings",
      "https://www.nytimes.com/2026/06/14/style/nightclub-opening.html",
      "https://www.reuters.com/markets/id2125550199",
    ]);
    for (const post of news) {
      const [reaction, title, url] = post.body.split("\n");
      expect(reaction && NEWS_REACTIONS.includes(reaction)).toBe(true);
      expect(reaction?.includes("@")).toBe(false);
      expect(contactViolation(reaction ?? "")).toBeNull();
      expect(post.news?.title).toBe(title);
      expect(post.news?.url).toBe(url);
      expect(post.news?.summary).toBe(reaction);
      expect(allowed.has(url ?? "")).toBe(true);
      expect(post.body.includes("@")).toBe(false);
      expect(contactViolation(post.body.split(url ?? "").join(" "))).toBeNull();
      expect(post.replyToBotId).toBeNull();
      const bot = OFFICIAL_BOTS.find((item) => item.id === post.botId)!;
      expect(bot.roomIds).toContain(post.roomId);
    }
    const perUrl = new Map<string, number>();
    for (const post of news) perUrl.set(post.news?.url ?? "", (perUrl.get(post.news?.url ?? "") ?? 0) + 1);
    for (const count of perUrl.values()) expect(count).toBeLessThanOrEqual(URL_REPEAT_LIMIT);
    expect(planned.some((post) => post.body.includes("tape@example.com"))).toBe(false);
    expect(planned.some((post) => post.body.includes("javascript:"))).toBe(false);

    const counts = new Map<string, number>();
    for (const post of planned) {
      const key = `${post.botId}|${hkDayKey(post.createdAt)}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    for (const [key, count] of counts) {
      const [botId, day] = key.split("|");
      const quota = dailyPostQuota(botId!, day!);
      expect(count).toBeLessThanOrEqual(quota);
      expect(quota).toBeGreaterThanOrEqual(5);
      expect(quota).toBeLessThanOrEqual(7);
    }
    const windowStart = NOW - MESSAGE_TTL_MS;
    for (const bot of OFFICIAL_BOTS) {
      for (let dayStart = hkDayStart(windowStart); dayStart <= hkDayStart(NOW); dayStart += HK_DAY_MS) {
        if (dayStart < windowStart || dayStart + HK_DAY_MS > NOW) continue;
        const day = hkDayKey(dayStart + 60_000);
        const rows = planned.filter((post) => post.botId === bot.id && hkDayKey(post.createdAt) === day);
        expect(rows).toHaveLength(dailyPostQuota(bot.id, day));
        const span = Math.max(...rows.map((row) => row.createdAt)) - Math.min(...rows.map((row) => row.createdAt));
        expect(span).toBeGreaterThan(12 * 60 * 60 * 1000);
      }
      expect(planned.some((post) => post.botId === bot.id && post.body === bot.sample)).toBe(true);
    }
    expect(planned.filter((post) => post.replyToBotId).length).toBeGreaterThan(20);
    const ids = new Set(planned.map((post) => post.id));
    expect(ids.size).toBe(planned.length);
    for (const post of scripted) expect(ids.has(post.id)).toBe(true);
  });

  it("falls back to the scripted schedule when headlines fail, time out, or arrive late", async () => {
    const failed = createLocalBackend({
      storage: memory(),
      now: () => NOW,
      schedule: () => () => undefined,
      loadHeadlines: async () => {
        throw new Error("news down");
      },
    });
    await flush();
    const scripted = planOfficialBotPosts(NOW);
    const failedRows = failed.getSnapshot().chatters;
    expect(failedRows.map((row) => row.id).sort()).toEqual(scripted.map((post) => post.id).sort());
    for (const post of scripted) {
      const row = failedRows.find((item) => item.id === post.id);
      expect(row?.body).toBe(post.body);
      expect(row?.news).toBeUndefined();
    }
    expect(failed.getSnapshot().threads).toEqual([]);
    expect(failed.getSnapshot().messages).toEqual([]);
    expect(failed.getSnapshot().friendIds).toEqual([]);

    let release: (items: Headline[]) => void = () => {};
    const pending = new Promise<Headline[]>((resolve) => {
      release = resolve;
    });
    const timers: Array<() => void> = [];
    const slow = createLocalBackend({
      storage: memory(),
      now: () => NOW,
      schedule: (fn) => {
        timers.push(fn);
        return () => {
          const index = timers.indexOf(fn);
          if (index >= 0) timers.splice(index, 1);
        };
      },
      loadHeadlines: () => pending,
    });
    const held = planOfficialBotPosts(NOW).filter((post) => post.newsSlot);
    expect(held.length).toBeGreaterThan(0);
    for (const post of held) {
      expect(slow.getSnapshot().chatters.some((row) => row.id === post.id)).toBe(false);
    }
    for (const fire of [...timers]) fire();
    for (const post of held) {
      const row = slow.getSnapshot().chatters.find((item) => item.id === post.id);
      expect(row?.body).toBe(post.body);
      expect(row?.news).toBeUndefined();
    }
    const before = slow.getSnapshot().chatters.length;
    release(HEADLINES);
    await flush();
    const after = slow.getSnapshot().chatters;
    expect(after).toHaveLength(before);
    expect(new Set(after.map((row) => row.id)).size).toBe(after.length);
    expect(after.every((row) => !row.news)).toBe(true);

    const live = createLocalBackend({
      storage: memory(),
      now: () => NOW,
      schedule: () => () => undefined,
      loadHeadlines: async () => HEADLINES,
    });
    await flush();
    const posted = live.getSnapshot().chatters.filter((row) => row.news);
    expect(posted.length).toBeGreaterThan(0);
    expect(posted.some((row) => row.body.includes("https://www.reuters.com/markets/id2125550199"))).toBe(true);
    for (const row of posted) {
      expect(row.body).toContain(row.news?.url ?? "");
      const reaction = row.body.split("\n")[0] ?? "";
      expect(NEWS_REACTIONS).toContain(reaction);
      expect(reaction.includes("@")).toBe(false);
      expect(contactViolation(reaction)).toBeNull();
      const bot = OFFICIAL_BOTS.find((item) => item.id === row.authorId)!;
      expect(bot.roomIds).toContain(row.roomId);
    }
    expect(live.getSnapshot().threads).toEqual([]);
    expect(live.getSnapshot().incomingTaps).toEqual([]);
    expect(live.getSnapshot().matchPeerIds.every((id) => !id.startsWith("bot_"))).toBe(true);
  });

  it("does not call the network when the auth base is unset", async () => {
    const calls: string[] = [];
    const fetchImpl: typeof fetch = async (input) => {
      calls.push(String(input));
      return new Response(JSON.stringify({ ok: false }), { status: 404 });
    };
    const local = createBackend("", { storage: memory(), schedule: () => () => undefined, fetchImpl });
    await flush();
    expect(calls).toEqual([]);
    expect(local.getSnapshot().chatters.some((row) => row.news)).toBe(false);

    const remote = createBackend("http://auth.test/", {
      storage: memory(),
      schedule: () => () => undefined,
      fetchImpl,
    });
    await flush();
    expect(calls).toContain("http://auth.test/api/auth/news");
    expect(remote.getSnapshot().chatters.some((row) => row.news)).toBe(false);
    expect(remote.getSnapshot().threads).toEqual([]);
    expect(headlinesFromPayload({ ok: true, items: [{ title: "Fed holds", link: "https://example.com/a", source: "Example", publishedAt: "2026-06-14T00:00:00Z", tags: ["markets"] }] })).toHaveLength(1);
    expect(headlinesFromPayload({ ok: true })).toEqual([]);
    expect(headlinesFromPayload(null)).toEqual([]);
  });
});
