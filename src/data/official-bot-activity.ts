/**
 * Predetermined official-bot schedule. No model call.
 * Each bot posts 5, 6, or 7 times per Asia/Hong_Kong calendar day,
 * spread from early morning through late evening, inside the 72-hour history.
 */

import { MESSAGE_TTL_MS } from "@/backend/types";
import { OFFICIAL_BOTS, plainHandle, type OfficialBot } from "@/data/official-bots";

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

function planBotDay(bot: OfficialBot, botIndex: number, dayStart: number, now: number): PlannedBotPost[] {
  const dayKey = hkDayKey(dayStart + 60_000);
  const quota = dailyPostQuota(bot.id, dayKey);
  const sampleDay = hkDayKey(now - 36 * 60 * 60 * 1000);
  const sampleSlot = botIndex % 5;
  const ordinal = dayNumber(dayStart);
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
        const line = bot.posts[(ordinal * 7 + slot) % bot.posts.length];
        if (!line) continue;
        roomId = line.roomId;
        body = line.body;
      }
    } else {
      const line = bot.posts[(ordinal * 7 + slot) % bot.posts.length];
      if (!line) continue;
      roomId = line.roomId;
      body = line.body;
    }
    posts.push({
      id: `botpost_${bot.id}_${dayKey}_${slot}`,
      botId: bot.id,
      roomId,
      body,
      createdAt,
      replyToBotId,
    });
  }
  return posts;
}

/** Lines whose clock time has already arrived and still sits inside the rolling history. */
export function planOfficialBotPosts(now: number): PlannedBotPost[] {
  const start = hkDayStart(now - MESSAGE_TTL_MS);
  const end = hkDayStart(now);
  const planned: PlannedBotPost[] = [];
  for (let dayStart = start; dayStart <= end; dayStart += HK_DAY_MS) {
    OFFICIAL_BOTS.forEach((bot, index) => {
      planned.push(...planBotDay(bot, index, dayStart, now));
    });
  }
  return planned;
}
