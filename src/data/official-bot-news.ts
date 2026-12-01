/**
 * Headline posts for official bots.
 * A reaction is attitude only. The title and URL are copied from the feed.
 */

import type { NewsLink } from "@/backend/types";
import type { OfficialBot } from "@/data/official-bots";
import { contactViolation } from "@/lib/contact";
import { sanitizeNewsUrl } from "@/lib/news-url";
import { matchTopicTags } from "@/lib/news-topics";

/** Same ceiling as a room line. A headline that does not fit is skipped, not trimmed. */
export const NEWS_POST_MAX = 280;

/** Same URL in the 72-hour history, across every official room. */
export const URL_REPEAT_LIMIT = 2;

export interface Headline {
  title: string;
  link: string;
  source: string;
  publishedAt: number;
  tags: readonly string[];
}

export interface NewsBudget {
  perUrl: Map<string, number>;
  perBot: Set<string>;
  perRoom: Set<string>;
}

export interface PickedNews {
  roomId: string;
  body: string;
  news: NewsLink;
}

const MILD = [
  "Of course.",
  "Noted.",
  "Sure.",
  "Fine.",
  "That tracks.",
  "Read it yourself.",
  "Seen.",
  "Make of it what you want.",
  "I will just leave this here.",
  "No commentary from me.",
] as const;

const SHARP = [
  "Another Monday.",
  "Who had this on their bingo card?",
  "The headline is the whole take.",
  "Filing this under weather.",
  "The calendar did this.",
  "Put it on the pile.",
  "The room can argue with the link.",
  "I am not adding a thesis.",
  "The link says the rest.",
  "This one is on the wire.",
] as const;

export const NEWS_REACTIONS: readonly string[] = [...MILD, ...SHARP];

/** Official rooms a tag can land in. A bot still has to already sit in the room. */
const TOPIC_ROOMS: Record<string, readonly string[]> = {
  markets: ["dir_02", "dir_16", "dir_20", "dir_31", "dir_38"],
  business: ["dir_22", "dir_26", "dir_34", "dir_43", "dir_45", "dir_17"],
  careers: ["dir_01", "dir_05", "dir_12", "dir_18", "dir_23", "dir_30", "dir_41", "dir_47", "dir_49", "dir_10", "dir_13", "dir_50"],
  layoffs: ["dir_01", "dir_18", "dir_30", "dir_12", "dir_49"],
  tech: ["dir_02", "dir_16", "dir_25"],
  crypto: ["dir_25", "dir_20", "dir_38"],
  sports: ["dir_08", "dir_09", "dir_35", "dir_48", "dir_06", "dir_39"],
  soccer: ["dir_09", "dir_35"],
  fitness: ["dir_06", "dir_19", "dir_39", "dir_44", "dir_32"],
  travel: ["dir_24", "dir_42", "dir_36", "dir_46"],
  realestate: ["dir_33", "dir_36"],
  nightlife: ["dir_07", "dir_11", "dir_29", "dir_40"],
  lifestyle: ["dir_07", "dir_14", "dir_15", "dir_32", "dir_46"],
};

export function emptyNewsBudget(): NewsBudget {
  return { perUrl: new Map(), perBot: new Set(), perRoom: new Set() };
}

/**
 * Feed URL for an official-bot post.
 * A bare digit run is left in place so an article id survives.
 * Emails, formatted phones, and contact links are still refused.
 * User-typed text does not use this.
 */
export function allowHeadlineUrl(raw: string): string | null {
  const url = sanitizeNewsUrl(raw);
  if (!url) return null;
  const shielded = url.replace(/(?<!\d)\d{10,15}(?!\d)/g, "x");
  if (contactViolation(shielded)) return null;
  return url;
}

function mix(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function cleanTitle(title: string): string {
  return title
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function newsReaction(bot: Pick<OfficialBot, "id" | "cynicism">, dayKey: string, slot: number): string {
  const pool = bot.cynicism >= 8 ? SHARP : MILD;
  return pool[mix(`${bot.id}|${dayKey}|${slot}|react`) % pool.length]!;
}

export function roomsForHeadline(item: { title: string; tags?: readonly string[] }): string[] {
  const tags = matchTopicTags(item.title, item.tags ?? []);
  const rooms: string[] = [];
  for (const tag of tags) {
    for (const id of TOPIC_ROOMS[tag] ?? []) {
      if (!rooms.includes(id)) rooms.push(id);
    }
  }
  return rooms;
}

function usable(item: Headline): item is Headline {
  return (
    !!item &&
    typeof item.title === "string" &&
    typeof item.link === "string" &&
    typeof item.source === "string" &&
    typeof item.publishedAt === "number" &&
    Number.isFinite(item.publishedAt)
  );
}

/**
 * One in-persona line for this slot, or null when nothing fits.
 * Does not rewrite the title or invent a URL. The same URL is used at most twice in the 72-hour history.
 */
export function pickOfficialNews(input: {
  bot: OfficialBot;
  dayKey: string;
  slot: number;
  createdAt: number;
  headlines: readonly Headline[];
  budget: NewsBudget;
}): PickedNews | null {
  const reaction = newsReaction(input.bot, input.dayKey, input.slot);
  if (reaction.includes("@") || contactViolation(reaction)) return null;
  const fits: PickedNews[] = [];
  for (const item of input.headlines) {
    if (!usable(item)) continue;
    if (item.publishedAt > input.createdAt) continue;
    const title = cleanTitle(item.title);
    const source = item.source.trim();
    const url = allowHeadlineUrl(item.link);
    if (!title || !source || !url) continue;
    if (title.includes("@") || title.includes("http://") || title.includes("https://")) continue;
    if (source.includes("@") || contactViolation(source) || contactViolation(title)) continue;
    const botUrl = `${input.bot.id}|${url}`;
    if ((input.budget.perUrl.get(url) ?? 0) >= URL_REPEAT_LIMIT) continue;
    if (input.budget.perBot.has(botUrl)) continue;
    const rooms = roomsForHeadline({ title, tags: item.tags }).filter((id) => input.bot.roomIds.includes(id));
    if (rooms.length === 0) continue;
    const openRooms = rooms.filter((id) => !input.budget.perRoom.has(`${id}|${url}`));
    const pool = openRooms.length > 0 ? openRooms : rooms;
    const roomId = pool[mix(`${input.bot.id}|${input.dayKey}|${input.slot}|room`) % pool.length]!;
    const body = `${reaction}\n${title}\n${url}`;
    if (body.length > NEWS_POST_MAX || body.includes("@") || contactViolation(body.split(url).join(" "))) continue;
    fits.push({
      roomId,
      body,
      news: { url, title, source, summary: reaction },
    });
  }
  if (fits.length === 0) return null;
  const chosen = fits[mix(`${input.bot.id}|${input.dayKey}|${input.slot}|pick`) % fits.length]!;
  const botUrl = `${input.bot.id}|${chosen.news.url}`;
  input.budget.perUrl.set(chosen.news.url, (input.budget.perUrl.get(chosen.news.url) ?? 0) + 1);
  input.budget.perBot.add(botUrl);
  input.budget.perRoom.add(`${chosen.roomId}|${chosen.news.url}`);
  return chosen;
}
