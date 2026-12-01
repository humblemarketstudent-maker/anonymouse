/**
 * Predetermined official-bot schedule. No model call.
 * Each bot posts 5, 6, or 7 times per Asia/Hong_Kong calendar day,
 * spread from early morning through late evening, inside the 72-hour history.
 * A headline, when one fits, replaces a line slot. It does not add a post.
 */

import { MESSAGE_TTL_MS, type NewsLink } from "@/backend/types";
import { OFFICIAL_BOTS, plainHandle, type OfficialBot } from "@/data/official-bots";
import { emptyNewsBudget, pickOfficialNews, type Headline, type NewsBudget } from "@/data/official-bot-news";

export const HK_OFFSET_MS = 8 * 60 * 60 * 1000;
export const HK_DAY_MS = 24 * 60 * 60 * 1000;

export interface PlannedBotPost {
  id: string;
  botId: string;
  roomId: string;
  body: string;
  createdAt: number;
  /** Set when this line answers another official bot in a shared room. */
  replyToBotId: string | null;
  /** Copied headline. Absent on a scripted line. */
  news?: NewsLink;
  /** Line slot a headline may fill. Still scripted when no headline fits. */
  newsSlot?: boolean;
}

export function stableHash(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Calendar day in Asia/Hong_Kong, which does not observe daylight saving. */
export function hkDayKey(timestamp: number): string {
  const shifted = new Date(timestamp + HK_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function hkDayStart(timestamp: number): number {
  const shifted = new Date(timestamp + HK_OFFSET_MS);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate()) - HK_OFFSET_MS;
}

export function dailyPostQuota(botId: string, dayKey: string): number {
  return 5 + (stableHash(`${botId}|${dayKey}`) % 3);
}

function dayNumber(dayStart: number): number {
  return Math.floor((dayStart + HK_OFFSET_MS) / HK_DAY_MS);
}

function slotTimestamp(botIndex: number, dayStart: number, slot: number, quota: number): number {
  const startMin = 5 * 60 + (botIndex % 6) * 8;
  const endMin = 23 * 60 + (botIndex % 5) * 8;
  const span = endMin - startMin;
  const base = startMin + ((slot + 0.5) / quota) * span;
  const jitter = ((botIndex * 5 + slot * 11) % 11) - 5;
  const minute = Math.round(Math.min(endMin, Math.max(startMin, base + jitter)));
  return dayStart + minute * 60 * 1000;
}

function othersInRoom(bot: OfficialBot, roomId: string): OfficialBot[] {
  return OFFICIAL_BOTS.filter((other) => other.id !== bot.id && other.roomIds.includes(roomId));
}

/** Later line slots only. Samples and replies stay scripted so the day still spans the clock. */
export function newsSlotSet(botId: string, botIndex: number, dayKey: string, sampleDay: string, quota: number): Set<number> {
  const sampleSlot = botIndex % 5;
  const open: number[] = [];
  for (let slot = 0; slot < quota; slot += 1) {
    const isSample = dayKey === sampleDay && slot === sampleSlot;
    const isReply = !isSample && slot % 3 === 2;
    if (!isSample && !isReply) open.push(slot);
  }
  const budget = 1 + (stableHash(`${botId}|${dayKey}|news`) % 2);
  return new Set(open.slice(-budget));
}

function scriptedLine(bot: OfficialBot, ordinal: number, slot: number): { roomId: string; body: string } | null {
  const line = bot.posts[(ordinal * 7 + slot) % bot.posts.length];
  if (!line) return null;
  return { roomId: line.roomId, body: line.body };
}

function planBotDay(
  bot: OfficialBot,
  botIndex: number,
  dayStart: number,
  now: number,
  headlines: readonly Headline[],
  budget: NewsBudget,
): PlannedBotPost[] {
  const dayKey = hkDayKey(dayStart + 60_000);
  const quota = dailyPostQuota(bot.id, dayKey);
  const sampleDay = hkDayKey(now - 36 * 60 * 60 * 1000);
  const sampleSlot = botIndex % 5;
  const ordinal = dayNumber(dayStart);
  const newsSlots = newsSlotSet(bot.id, botIndex, dayKey, sampleDay, quota);
  const posts: PlannedBotPost[] = [];
  const used = new Set<number>();
  for (let slot = 0; slot < quota; slot += 1) {
    let createdAt = slotTimestamp(botIndex, dayStart, slot, quota);
    while (used.has(createdAt)) createdAt += 60_000;
    used.add(createdAt);
    if (createdAt > now || createdAt < now - MESSAGE_TTL_MS) continue;
    const isSample = dayKey === sampleDay && slot === sampleSlot;
    const isReply = !isSample && slot % 3 === 2;
    let roomId = bot.mainRoomId;
    let body = bot.sample;
    let replyToBotId: string | null = null;
    let news: NewsLink | undefined;
    if (isSample) {
      roomId = bot.mainRoomId;
      body = bot.sample;
    } else if (isReply) {
      const script = bot.replies[(ordinal + slot) % bot.replies.length];
      if (!script) continue;
      const others = othersInRoom(bot, script.roomId);
      const target = others.length > 0 ? others[stableHash(`${bot.id}|${dayKey}|${slot}`) % others.length] : undefined;
      if (target) {
        roomId = script.roomId;
        body = script.body.replaceAll("{alias}", plainHandle(target.handle));
        replyToBotId = target.id;
      } else {
        const line = scriptedLine(bot, ordinal, slot);
        if (!line) continue;
        roomId = line.roomId;
        body = line.body;
      }
    } else if (newsSlots.has(slot) && headlines.length > 0) {
      const picked = pickOfficialNews({ bot, dayKey, slot, createdAt, headlines, budget });
      if (picked) {
        roomId = picked.roomId;
        body = picked.body;
        news = picked.news;
      } else {
        const line = scriptedLine(bot, ordinal, slot);
        if (!line) continue;
        roomId = line.roomId;
        body = line.body;
      }
    } else {
      const line = scriptedLine(bot, ordinal, slot);
      if (!line) continue;
      roomId = line.roomId;
      body = line.body;
    }
    const post: PlannedBotPost = {
      id: `botpost_${bot.id}_${dayKey}_${slot}`,
      botId: bot.id,
      roomId,
      body,
      createdAt,
      replyToBotId,
    };
    if (newsSlots.has(slot)) post.newsSlot = true;
    if (news) post.news = news;
    posts.push(post);
  }
  return posts;
}

/**
 * Lines whose clock time has already arrived and still sit inside the rolling history.
 * Pass headlines to fill news slots. An empty list is the scripted schedule.
 */
export function planOfficialBotPosts(now: number, headlines: readonly Headline[] = []): PlannedBotPost[] {
  const start = hkDayStart(now - MESSAGE_TTL_MS);
  const end = hkDayStart(now);
  const planned: PlannedBotPost[] = [];
  const budget = emptyNewsBudget();
  const usable = headlines.filter(
    (item) => item && typeof item.title === "string" && typeof item.link === "string" && Number.isFinite(item.publishedAt),
  );
  for (let dayStart = start; dayStart <= end; dayStart += HK_DAY_MS) {
    OFFICIAL_BOTS.forEach((bot, index) => {
      planned.push(...planBotDay(bot, index, dayStart, now, usable, budget));
    });
  }
  return planned;
}
