import { contactViolation } from "../../src/lib/contact.ts";
import { matchTopicTags } from "../../src/lib/news-topics.ts";
import { sanitizeNewsUrl } from "../../src/lib/news-url.ts";

export interface FeedSource {
  url: string;
  source: string;
  tags: readonly string[];
  /** Keep a story only when its title matches a topic. Used for broad wires such as health. */
  keywordsOnly?: boolean;
}

export interface PublicNewsItem {
  title: string;
  link: string;
  source: string;
  publishedAt: string;
  tags: string[];
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const SKEW_MS = 2 * 60 * 60 * 1000;

/**
 * Public RSS feeds. No API key.
 * Careers and layoffs are not a separate wire: business headlines pick up those tags from the title.
 */
export const FEEDS: readonly FeedSource[] = [
  { url: "https://feeds.bbci.co.uk/news/business/rss.xml", source: "BBC News", tags: ["markets", "business"] },
  { url: "https://feeds.bbci.co.uk/news/technology/rss.xml", source: "BBC News", tags: ["tech"] },
  { url: "https://feeds.bbci.co.uk/sport/football/rss.xml", source: "BBC Sport", tags: ["soccer"] },
  { url: "https://feeds.bbci.co.uk/news/health/rss.xml", source: "BBC News", tags: ["fitness", "lifestyle"], keywordsOnly: true },
  { url: "https://www.theguardian.com/business/rss", source: "The Guardian", tags: ["markets", "business"] },
  { url: "https://www.theguardian.com/technology/rss", source: "The Guardian", tags: ["tech"] },
  { url: "https://www.theguardian.com/football/rss", source: "The Guardian", tags: ["soccer"] },
  { url: "https://www.theguardian.com/travel/rss", source: "The Guardian", tags: ["travel"] },
  { url: "https://www.theguardian.com/sport/rss", source: "The Guardian", tags: ["sports"] },
  { url: "https://feeds.npr.org/1006/rss.xml", source: "NPR", tags: ["markets", "business"] },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Business.xml", source: "The New York Times", tags: ["markets", "business"] },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml", source: "The New York Times", tags: ["tech"] },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/RealEstate.xml", source: "The New York Times", tags: ["realestate"] },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Travel.xml", source: "The New York Times", tags: ["travel"] },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Soccer.xml", source: "The New York Times", tags: ["soccer"] },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/Health.xml", source: "The New York Times", tags: ["fitness", "lifestyle"], keywordsOnly: true },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/DiningandWine.xml", source: "The New York Times", tags: ["nightlife", "lifestyle"] },
  { url: "https://rss.nytimes.com/services/xml/rss/nyt/FashionandStyle.xml", source: "The New York Times", tags: ["lifestyle"] },
  { url: "https://cointelegraph.com/rss", source: "Cointelegraph", tags: ["crypto"] },
  { url: "https://www.coindesk.com/arc/outboundfeeds/rss/", source: "CoinDesk", tags: ["crypto"] },
  { url: "https://www.espn.com/espn/rss/soccer/news", source: "ESPN", tags: ["soccer"] },
  { url: "https://www.cnbc.com/id/100003114/device/rss/rss.html", source: "CNBC", tags: ["markets", "business"] },
  { url: "https://feeds.marketwatch.com/marketwatch/topstories/", source: "MarketWatch", tags: ["markets", "business"] },
];

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => fromCode(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => fromCode(Number.parseInt(dec, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function fromCode(code: number): string {
  if (!Number.isFinite(code) || code < 32 || code === 127 || code > 0x10ffff) return "";
  try {
    return String.fromCodePoint(code);
  } catch {
    return "";
  }
}

function decodeText(value: string): string {
  const cdata = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const plain = cdata.replace(/<\/?[a-z][^>]*>/gi, "");
  return decodeEntities(plain).replace(/\s+/g, " ").trim();
}

function decodeLink(value: string): string {
  const cdata = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const plain = cdata.replace(/<\/?[a-z][^>]*>/gi, "");
  return decodeEntities(plain).trim();
}

function blocks(xml: string, tag: string): string[] {
  const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, "gi");
  return [...xml.matchAll(re)].map((match) => match[1] ?? "");
}

function element(block: string, name: string): string {
  const re = new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)</${name}>`, "i");
  return re.exec(block)?.[1] ?? "";
}

function atomHref(block: string): string {
  const links = [...block.matchAll(/<link\b([^>]*)\/?>/gi)];
  let fallback = "";
  for (const match of links) {
    const attrs = match[1] ?? "";
    const href = /href\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1] ?? "";
    if (!href) continue;
    const rel = (/rel\s*=\s*["']([^"']+)["']/i.exec(attrs)?.[1] ?? "alternate").toLowerCase();
    if (rel.split(/\s+/).includes("alternate")) return decodeLink(href);
    if (!fallback && !rel.split(/\s+/).includes("self")) fallback = href;
  }
  return decodeLink(fallback);
}

function readLink(block: string): string {
  const rss = decodeLink(element(block, "link"));
  if (/^https?:\/\//i.test(rss)) return rss;
  return atomHref(block);
}

function readDate(block: string): number | null {
  const raw = decodeText(element(block, "pubDate") || element(block, "published") || element(block, "updated") || element(block, "dc:date"));
  if (!raw) return null;
  const parsed = Date.parse(raw);
  return Number.isFinite(parsed) ? parsed : null;
}

export function sanitizePublicItems(items: readonly PublicNewsItem[]): PublicNewsItem[] {
  const out: PublicNewsItem[] = [];
  for (const item of items) {
    if (!item || typeof item.title !== "string" || typeof item.link !== "string") continue;
    if (typeof item.source !== "string" || typeof item.publishedAt !== "string") continue;
    const title = item.title.trim();
    const source = item.source.trim();
    const link = sanitizeNewsUrl(item.link);
    if (!title || !source || !link) continue;
    if (title.includes("@") || source.includes("@") || link.includes("@")) continue;
    const blob = [title, source, link].join("\n");
    if (contactViolation(blob)) continue;
    const tags = matchTopicTags(title, Array.isArray(item.tags) ? item.tags : []);
    out.push({ title, link, source, publishedAt: item.publishedAt, tags });
  }
  return out;
}

/** RSS 2.0 items and Atom entries. Titles and links are taken from the document, not invented. */
export function parseFeed(xml: string, feed: FeedSource, now: number): PublicNewsItem[] {
  if (!xml || xml.length > 2_000_000) return [];
  if (!/<(rss|feed|item|entry)\b/i.test(xml)) return [];
  const chunks = [...blocks(xml, "item"), ...blocks(xml, "entry")];
  const items: PublicNewsItem[] = [];
  for (const chunk of chunks) {
    const title = decodeText(element(chunk, "title"));
    const link = readLink(chunk);
    const published = readDate(chunk);
    if (!title || title.length < 8 || title.length > 240) continue;
    if (!published || published < now - WEEK_MS || published > now + SKEW_MS) continue;
    const safe = sanitizeNewsUrl(link);
    if (!safe) continue;
    const tags = matchTopicTags(title, feed.keywordsOnly ? [] : feed.tags);
    if (tags.length === 0) continue;
    items.push({
      title,
      link: safe,
      source: feed.source,
      publishedAt: new Date(published).toISOString(),
      tags,
    });
    if (items.length >= 6) break;
  }
  return sanitizePublicItems(items);
}
