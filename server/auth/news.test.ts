import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { loadConfig } from "./config.ts";
import { FEEDS, parseFeed } from "./feeds.ts";
import { createNewsService } from "./news.ts";

const NOW = Date.parse("2026-06-15T06:00:00Z");

const RSS = `<?xml version="1.0"?>
<rss version="2.0">
  <channel>
    <title>Example Business</title>
    <item>
      <title><![CDATA[Fed holds rates as inflation stalls]]></title>
      <link>https://www.bbc.co.uk/news/business/fed-holds?at_medium=RSS&amp;at_campaign=rss&amp;id=9</link>
      <pubDate>Mon, 15 Jun 2026 02:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Email the desk at tape@example.com</title>
      <link>https://www.bbc.co.uk/news/business/secret-mail</link>
      <pubDate>Mon, 15 Jun 2026 02:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Job cuts hit the trading floor</title>
      <link>javascript:alert(1)</link>
      <pubDate>Mon, 15 Jun 2026 02:00:00 GMT</pubDate>
    </item>
    <item>
      <title>Ancient print from last year</title>
      <link>https://www.bbc.co.uk/news/business/old-print</link>
      <pubDate>Mon, 15 Jun 2024 02:00:00 GMT</pubDate>
    </item>
  </channel>
</rss>`;

const ATOM = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Sport</title>
  <entry>
    <title>Premier League title race tightens after a late winner</title>
    <link rel="alternate" href="https://www.bbc.co.uk/sport/football/title-race?utm_source=feed&amp;utm_medium=rss"/>
    <updated>2026-06-14T12:00:00Z</updated>
  </entry>
  <entry>
    <title>Ignore this self link</title>
    <link rel="self" href="https://www.bbc.co.uk/sport/football/feed"/>
    <updated>2026-06-14T12:00:00Z</updated>
  </entry>
</feed>`;

function listen(server: Server): Promise<number> {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address() as AddressInfo;
      resolve(address.port);
    });
  });
}

async function close(server: Server) {
  await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
}

describe("headline feeds", () => {
  it("parses RSS and Atom, strips tracking, and drops unsafe or stale items", () => {
    const rss = parseFeed(RSS, { url: "https://feeds.example/business", source: "BBC News", tags: ["markets", "business"] }, NOW);
    expect(rss).toHaveLength(1);
    expect(rss[0]).toMatchObject({
      title: "Fed holds rates as inflation stalls",
      link: "https://www.bbc.co.uk/news/business/fed-holds?id=9",
      source: "BBC News",
    });
    expect(rss[0]?.tags).toEqual(expect.arrayContaining(["markets", "business"]));
    expect(JSON.stringify(rss)).not.toContain("@");
    expect(JSON.stringify(rss)).not.toContain("tape@example.com");
    expect(JSON.stringify(rss)).not.toContain("javascript:");
    expect(JSON.stringify(rss)).not.toContain("at_medium");
    expect(JSON.stringify(rss)).not.toContain("at_campaign");

    const atom = parseFeed(ATOM, { url: "https://feeds.example/sport", source: "BBC Sport", tags: ["sports"] }, NOW);
    expect(atom).toHaveLength(1);
    expect(atom[0]?.link).toBe("https://www.bbc.co.uk/sport/football/title-race");
    expect(atom[0]?.tags).toContain("soccer");
    expect(atom[0]?.tags).not.toContain("sports");
    expect(parseFeed("<!doctype html><html><title>nope</title></html>", { url: "https://feeds.example/x", source: "X", tags: ["markets"] }, NOW)).toEqual([]);

    const health = parseFeed(
      `<?xml version="1.0"?><rss><channel>
        <item><title>Marathon training plan for a first race</title><link>https://www.bbc.co.uk/news/health/marathon</link><pubDate>Mon, 15 Jun 2026 02:00:00 GMT</pubDate></item>
        <item><title>Hospital supply of a cancer drug improves</title><link>https://www.bbc.co.uk/news/health/drug</link><pubDate>Mon, 15 Jun 2026 02:00:00 GMT</pubDate></item>
      </channel></rss>`,
      { url: "https://feeds.example/health", source: "BBC News", tags: ["fitness"], keywordsOnly: true },
      NOW,
    );
    expect(health.map((item) => item.title)).toEqual(["Marathon training plan for a first race"]);
    expect(health[0]?.tags).toContain("fitness");
  });

  it("lists only https feeds with a source and at least one topic", () => {
    expect(FEEDS.length).toBeGreaterThanOrEqual(10);
    for (const feed of FEEDS) {
      expect(feed.url.startsWith("https://")).toBe(true);
      expect(feed.source.includes("@")).toBe(false);
      expect(feed.tags.length).toBeGreaterThan(0);
    }
  });

  it("caches a successful read and serves the last good list when a refresh fails", async () => {
    let clock = NOW;
    let mode: "ok" | "down" = "ok";
    let hits = 0;
    const service = createNewsService({
      now: () => clock,
      cacheMs: 45 * 60 * 1000,
      timeoutMs: 200,
      feeds: [{ url: "https://feeds.example/business", source: "BBC News", tags: ["markets", "business"] }],
      fetchImpl: async () => {
        hits += 1;
        if (mode === "down") throw new Error("upstream down");
        return new Response(RSS, { status: 200 });
      },
    });
    const first = await service.load();
    expect(first).toHaveLength(1);
    expect(await service.load()).toEqual(first);
    expect(hits).toBe(1);
    clock += 46 * 60 * 1000;
    mode = "down";
    expect(await service.load()).toEqual(first);
    expect(hits).toBe(2);
    expect(JSON.stringify(first)).not.toContain("@");
  });

  it("returns an empty list when a feed does not answer in time", async () => {
    const service = createNewsService({
      now: () => NOW,
      cacheMs: 45 * 60 * 1000,
      timeoutMs: 40,
      feeds: [{ url: "https://feeds.example/slow", source: "Example", tags: ["markets"] }],
      fetchImpl: (_input, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    });
    await expect(service.load()).resolves.toEqual([]);
  });
});

describe("GET /api/auth/news", () => {
  it("returns titles and links only, and does not change the health or OTP routes", async () => {
    const config = loadConfig({
      NODE_ENV: "production",
      AUTH_PORT: "8788",
      TWILIO_ACCOUNT_SID: "",
      TWILIO_AUTH_TOKEN: "",
      TWILIO_VERIFY_SERVICE_SID: "",
      AUTH_SESSION_SECRET: "test-session-secret-value",
      ALLOW_DEMO_OTP: "false",
      CORS_ORIGIN: "https://anonymouse.lol",
    });
    const app = createApp({
      config,
      now: () => NOW,
      news: {
        load: async () => [
          {
            title: "Fed holds rates",
            link: "https://www.bbc.co.uk/news/fed-holds?utm_source=rss",
            source: "BBC News",
            publishedAt: new Date(NOW).toISOString(),
            tags: ["markets"],
          },
          {
            title: "write tape@example.com",
            link: "https://www.bbc.co.uk/news/mail",
            source: "BBC News",
            publishedAt: new Date(NOW).toISOString(),
            tags: ["business"],
          },
        ],
      },
    });
    const server = createServer((req, res) => {
      void app(req, res);
    });
    const port = await listen(server);
    const base = `http://127.0.0.1:${port}`;
    try {
      const health = await fetch(`${base}/api/auth/health`);
      expect(await health.json()).toEqual({ ok: true });
      const news = await fetch(`${base}/api/auth/news`, { headers: { origin: "https://anonymouse.lol" } });
      expect(news.status).toBe(200);
      expect(news.headers.get("access-control-allow-origin")).toBe("https://anonymouse.lol");
      const payload = (await news.json()) as { ok: boolean; items: Array<Record<string, unknown>> };
      expect(payload.ok).toBe(true);
      expect(payload.items).toHaveLength(1);
      expect(payload.items[0]).toEqual({
        title: "Fed holds rates",
        link: "https://www.bbc.co.uk/news/fed-holds",
        source: "BBC News",
        publishedAt: new Date(NOW).toISOString(),
        tags: ["markets"],
      });
      const text = JSON.stringify(payload);
      expect(text).not.toContain("@");
      expect(text).not.toContain("email");
      expect(text).not.toContain("utm_source");
      const denied = await fetch(`${base}/api/auth/request-otp`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "https://anonymouse.lol" },
        body: JSON.stringify({ contact: "tape@example.com" }),
      });
      expect(denied.status).toBe(503);
      expect(await denied.text()).not.toContain("tape@example.com");
      const posted = await fetch(`${base}/api/auth/news`, { method: "POST" });
      expect(posted.status).toBe(404);
    } finally {
      await close(server);
    }
  });
});
