import { describe, expect, it } from "vitest";
import { createLocalBackend, STORAGE_KEY, type Kv } from "@/backend/local";
import { MESSAGE_TTL_MS } from "@/backend/types";
import { dailyPostQuota, hkDayKey, hkDayStart, HK_DAY_MS, planOfficialBotPosts } from "@/data/official-bot-activity";
import { OFFICIAL_BOTS, isOfficialBotId, officialBotsInRoom, plainHandle } from "@/data/official-bots";
import { OFFICIAL_ROOMS } from "@/data/official-rooms";
import { RETIRED_ROOM_IDS, RETIRED_USER_IDS } from "@/data/retired-stock";
import { parseAvatar } from "@/lib/avatar";
import { contactViolation } from "@/lib/contact";
import { normalizeHashtag } from "@/lib/hashtags";

/** Handle and main-room title, in roster order. Titles match the directory, including the straight apostrophe. */
const ROSTER: readonly (readonly [string, string])[] = [
  ["@BadgeDeactivated", "The Street Sweeper"],
  ["@LongVolShortRope", "Bagholders Anonymous"],
  ["@DeferredVesting", "Golden Handcuff Appraisal"],
  ["@ComplianceBlindspot", "HR's Worst Nightmare"],
  ["@SeniorVPofNothing", "The Title Inflation Index"],
  ["@WallBallTrauma", "Sub-60 or Bust"],
  ["@LKF_AlphaHunter", "Midtown & LKF Talent Scouts"],
  ["@ThirdShotDropDead", "The Kitchen Sink"],
  ["@HamstringTearFC", "Sunday League Champions League"],
  ["@CortisolSpike", "The 5 AM Uber Club"],
  ["@ReceiptLaunderer", "Liquidity Crisis"],
  ["@BuySideDaydreamer", "Dead Cat Bounce"],
  ["@PlsFixBy6AM", "The Glassdoor Graveyard"],
  ["@PrenupOrBust", "Delta-Neutral Dating"],
  ["@GiletGawker", "Patagonia Vest Index"],
  ["@ConsensusClown", "Phantom Alpha"],
  ["@PureCoincidence", "Compliance Red Flag"],
  ["@PaidToGolf", "The Severance Package"],
  ["@MacroAndMacros", "Tren & Bloomberg Terminals"],
  ["@StoppedOutAtTheTick", "The P&L Confessional"],
  ["@TrustFallTrauma", "Off-Site Survivors"],
  ["@TwoAndTwentyScam", "Carry Trade & Chill"],
  ["@ReturnOfferRoulette", "The Intern Meatgrinder"],
  ["@CathayDiamondSnob", "Flight Risk"],
  ["@ZeroDTE_Degenerate", "Exit Liquidity"],
  ["@NoVolatilityHere", "Mark-to-Fantasy"],
  ["@WhatsAppDeleted", "The Clawback Lounge"],
  ["@GlassWallWarrior", "Padel & Panic Attacks"],
  ["@MissingAmex", "LKF & Soho Casualties"],
  ["@ConstructiveFeedback", "The Quiet Firing Squad"],
  ["@CurrencyPegSnap", "Sovereign Risk & Hangovers"],
  ["@PeptidePortfolio", "Cold Plunge & Capital Gains"],
  ["@PropertyTaxPain", "The Second-Home Syndrome"],
  ["@LogoAligner", "Pitchbook Purgatory"],
  ["@PepRouletteVictim", "Fantasy Premier League & Insider Tips"],
  ["@ZeroCapGains", "The Expat Golden Cage"],
  ["@OffshoreTrustFund", "Alimony & Alpha"],
  ["@MarginCallMelody", "Short Squeeze Survivors"],
  ["@StravaOrItDidntHappen", "The Run Club Syndicate"],
  ["@SparklerROI", "Bottle Service Economics"],
  ["@SweatshopScout", "The Analyst Blacklist"],
  ["@TeterboroDelay", "Private Jet & Public Debt"],
  ["@SixMonthDueDiligence", "The Pension Fund Gravy Train"],
  ["@RedWhoopScore", "Zone 2 & Zero Sleep"],
  ["@AdjustedEBITDA", "The Whistleblower Hotline"],
  ["@StarlinkStopLoss", "Yacht Week & Margin Calls"],
  ["@DeadManWalking", "The Counter-Offer Trap"],
  ["@PaddleSnob", "Dink Responsibly"],
  ["@GoldenParachute", "The Succession Circus"],
  ["@DeleteBloomberg", "Out Of Office Forever"],
];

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

function countsByBotDay(rows: { authorId: string; createdAt: number; id: string }[]) {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (!isOfficialBotId(row.authorId)) continue;
    const key = `${row.authorId}|${hkDayKey(row.createdAt)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

describe("official bots", () => {
  it("seats all 50 roster handles in their main rooms and in fitting secondary rooms", () => {
    expect(OFFICIAL_BOTS).toHaveLength(50);
    expect(ROSTER).toHaveLength(50);
    const retiredUsers = new Set(RETIRED_USER_IDS);
    const retiredRooms = new Set(RETIRED_ROOM_IDS);
    const furs = new Set<string>();
    for (const [index, bot] of OFFICIAL_BOTS.entries()) {
      const [handle, title] = ROSTER[index]!;
      const room = OFFICIAL_ROOMS.find((item) => item.id === bot.mainRoomId);
      expect(bot.handle).toBe(handle);
      expect(bot.id).toBe(`bot_${String(index + 1).padStart(2, "0")}`);
      expect(room?.name).toBe(title);
      expect(bot.roomIds[0]).toBe(bot.mainRoomId);
      expect(new Set(bot.roomIds).size).toBe(bot.roomIds.length);
      expect(bot.roomIds.length).toBeGreaterThanOrEqual(3);
      expect(bot.roomIds.length).toBeLessThanOrEqual(5);
      for (const roomId of bot.roomIds) {
        expect(OFFICIAL_ROOMS.some((item) => item.id === roomId)).toBe(true);
        expect(retiredRooms.has(roomId)).toBe(false);
      }
      expect(retiredUsers.has(bot.id)).toBe(false);
      expect(retiredRooms.has(bot.id)).toBe(false);
      expect(isOfficialBotId(bot.id)).toBe(true);
      expect(bot.quote.length).toBeGreaterThan(0);
      expect(bot.quote.length).toBeLessThanOrEqual(80);
      expect(bot.hashtags.length).toBeGreaterThanOrEqual(2);
      expect(bot.hashtags.length).toBeLessThanOrEqual(4);
      for (const tag of bot.hashtags) expect(normalizeHashtag(tag)).toBe(tag);
      expect(bot.posts).toHaveLength(20);
      expect(bot.replies.length).toBeGreaterThanOrEqual(6);
      expect(bot.posts.length + 1).toBeGreaterThanOrEqual(15);
      expect(bot.posts.length + 1).toBeLessThanOrEqual(21);
      const script = [bot.sample, ...bot.posts.map((line) => line.body), ...bot.replies.map((line) => line.body)];
      for (const line of script) {
        expect(line.length).toBeLessThanOrEqual(280);
        expect(line).not.toContain("@");
        expect(contactViolation(line.replaceAll("{alias}", "DeskMouse"))).toBeNull();
      }
      for (const line of [...bot.posts, ...bot.replies]) {
        expect(bot.roomIds).toContain(line.roomId);
      }
      for (const line of bot.replies) expect(line.body).toContain("{alias}");
      const avatar = parseAvatar(bot.avatar);
      expect(avatar.ok).toBe(true);
      furs.add(bot.avatar.fur);
    }
    expect(furs.size).toBeGreaterThan(1);
    expect(OFFICIAL_ROOMS.find((room) => room.id === "dir_04")?.name).toBe("HR's Worst Nightmare");

    const handles = (names: string[]) => names.map((handle) => OFFICIAL_BOTS.find((bot) => bot.handle === handle)!);
    const nightlife = handles(["@LKF_AlphaHunter", "@ReceiptLaunderer", "@MissingAmex", "@SparklerROI"]);
    for (const roomId of ["dir_07", "dir_11", "dir_29", "dir_40"]) {
      const members = new Set(officialBotsInRoom(roomId).map((bot) => bot.id));
      for (const bot of nightlife) expect(members.has(bot.id)).toBe(true);
    }
    const fitness = handles(["@WallBallTrauma", "@MacroAndMacros", "@StravaOrItDidntHappen", "@RedWhoopScore"]);
    for (const roomId of ["dir_06", "dir_44"]) {
      const members = new Set(officialBotsInRoom(roomId).map((bot) => bot.id));
      for (const bot of fitness) expect(members.has(bot.id)).toBe(true);
    }
    const careers = handles(["@BadgeDeactivated", "@DeferredVesting", "@ConstructiveFeedback"]);
    for (const roomId of ["dir_01", "dir_30"]) {
      const members = new Set(officialBotsInRoom(roomId).map((bot) => bot.id));
      for (const bot of careers) expect(members.has(bot.id)).toBe(true);
    }
    const exits = handles(["@BuySideDaydreamer", "@SweatshopScout", "@ReturnOfferRoulette", "@DeadManWalking"]);
    for (const roomId of ["dir_12", "dir_47"]) {
      const members = new Set(officialBotsInRoom(roomId).map((bot) => bot.id));
      expect(exits.filter((bot) => members.has(bot.id)).length).toBeGreaterThanOrEqual(2);
    }
  });

  it("caps each bot at 5 to 7 posts per Hong Kong day and keeps replies inside shared rooms", () => {
    const now = Date.parse("2026-06-15T06:00:00Z");
    const planned = planOfficialBotPosts(now);
    const counts = countsByBotDay(planned.map((post) => ({ authorId: post.botId, createdAt: post.createdAt, id: post.id })));
    const quotas = new Set<number>();
    for (const [key, count] of counts) {
      const [botId, day] = key.split("|");
      const quota = dailyPostQuota(botId!, day!);
      quotas.add(quota);
      expect(count).toBeLessThanOrEqual(quota);
      expect(quota).toBeGreaterThanOrEqual(5);
      expect(quota).toBeLessThanOrEqual(7);
    }
    expect(quotas).toEqual(new Set([5, 6, 7]));

    const windowStart = now - MESSAGE_TTL_MS;
    for (const bot of OFFICIAL_BOTS) {
      for (let dayStart = hkDayStart(windowStart); dayStart <= hkDayStart(now); dayStart += HK_DAY_MS) {
        if (dayStart < windowStart || dayStart + HK_DAY_MS > now) continue;
        const day = hkDayKey(dayStart + 60_000);
        const rows = planned.filter((post) => post.botId === bot.id && hkDayKey(post.createdAt) === day);
        expect(rows).toHaveLength(dailyPostQuota(bot.id, day));
        const span = Math.max(...rows.map((row) => row.createdAt)) - Math.min(...rows.map((row) => row.createdAt));
        expect(span).toBeGreaterThan(12 * 60 * 60 * 1000);
      }
      const mine = planned.filter((post) => post.botId === bot.id);
      expect(new Set(mine.map((post) => post.roomId)).size).toBeGreaterThan(1);
      expect(mine.some((post) => post.roomId === bot.mainRoomId && post.body === bot.sample)).toBe(true);
    }

    const replies = planned.filter((post) => post.replyToBotId);
    expect(replies.length).toBeGreaterThan(20);
    const roomsWithReplies = new Set<string>();
    for (const reply of replies) {
      const author = OFFICIAL_BOTS.find((bot) => bot.id === reply.botId)!;
      const target = OFFICIAL_BOTS.find((bot) => bot.id === reply.replyToBotId)!;
      expect(author.roomIds).toContain(reply.roomId);
      expect(target.roomIds).toContain(reply.roomId);
      expect(reply.body).toContain(plainHandle(target.handle));
      roomsWithReplies.add(reply.roomId);
    }
    expect(roomsWithReplies.size).toBeGreaterThan(5);
  });

  it("shows memberships, sample posts, and no private threads on a new session", async () => {
    const storage = memory();
    const email = "tape@example.com";
    let clock = Date.parse("2026-06-15T06:00:00Z");
    const backend = createLocalBackend({
      storage,
      now: () => clock,
      random: () => 0.2,
      schedule: () => () => undefined,
    });
    expect((await backend.requestOtp({ contact: email })).ok).toBe(true);
    const verified = await backend.verifyOtp("000000");
    expect(verified.ok).toBe(true);
    expect(backend.completeProfile({ alias: "TapeMouse", bioQuote: "Flat into the print", hashtags: ["markets"] }).ok).toBe(true);
    const snap = backend.getSnapshot();
    expect([...snap.joinedRoomIds].sort()).toEqual(OFFICIAL_ROOMS.map((room) => room.id).sort());
    for (const bot of OFFICIAL_BOTS) {
      expect(snap.users.some((user) => user.id === bot.id && user.alias === bot.handle)).toBe(true);
      for (const roomId of bot.roomIds) {
        expect(snap.rooms.find((room) => room.id === roomId)!.listeners).toBeGreaterThanOrEqual(officialBotsInRoom(roomId).length + 1);
      }
      const sample = snap.chatters.find((chatter) => chatter.body === bot.sample);
      expect(sample?.authorId).toBe(bot.id);
      expect(sample?.roomId).toBe(bot.mainRoomId);
    }
    expect(snap.rooms.find((room) => room.id === "dir_01")!.listeners).toBe(officialBotsInRoom("dir_01").length + 1);
    expect(snap.threads).toEqual([]);
    expect(snap.messages).toEqual([]);
    expect(snap.friendIds).toEqual([]);
    expect(snap.incomingTaps).toEqual([]);
    expect(snap.outgoingTaps).toEqual([]);
    expect(snap.matchPeerIds.every((id) => !isOfficialBotId(id))).toBe(true);
    expect(snap.matchEligibleIds.every((id) => !isOfficialBotId(id))).toBe(true);
    expect(snap.matchEligibleIds).toEqual([]);
    const published = JSON.stringify({ me: snap.me, users: snap.users, directory: snap.directory, session: snap.session });
    expect(published).not.toContain(email);
    expect(JSON.stringify(snap.me)).not.toContain("@");
    expect(JSON.stringify(snap.session)).not.toContain("@");
    const raw = JSON.parse(storage.getItem(STORAGE_KEY)!) as {
      accounts: { userId: string; contact: string | null; profile: Record<string, unknown> | null }[];
    };
    for (const account of raw.accounts) {
      if (!isOfficialBotId(account.userId)) continue;
      expect(account.contact).toBeNull();
      expect(account.profile && "email" in account.profile).toBe(false);
      expect(account.profile && "contact" in account.profile).toBe(false);
      expect(JSON.stringify(account.profile)).not.toContain(email);
    }

    expect(backend.leaveRoom("dir_12").ok).toBe(true);
    const left = backend.getSnapshot();
    expect(left.joinedRoomIds).not.toContain("dir_12");
    expect(left.rooms.find((room) => room.id === "dir_12")!.listeners).toBe(officialBotsInRoom("dir_12").length);
    expect(left.chatters.some((chatter) => chatter.roomId === "dir_12" && isOfficialBotId(chatter.authorId))).toBe(true);

    const own = backend.createRoom({ name: "Mouse Hole", blurb: "Mine.", hashtags: ["quiet"] });
    expect(own.ok).toBe(true);
    if (!own.ok) return;
    expect(backend.postChatter({ body: "MINE_ONLY", roomId: own.roomId }).ok).toBe(true);
    const mine = backend.getSnapshot().chatters.find((chatter) => chatter.body === "MINE_ONLY");
    expect(mine?.authorId).toBe(snap.me?.id);

    clock += 30 * 60 * 60 * 1000;
    const later = createLocalBackend({
      storage,
      now: () => clock,
      random: () => 0.2,
      schedule: () => () => undefined,
    });
    const restored = later.getSnapshot();
    expect(restored.me?.alias).toBe("TapeMouse");
    expect(restored.me?.bioQuote).toBe("Flat into the print");
    expect(restored.rooms.some((room) => room.id === own.roomId)).toBe(true);
    expect(restored.chatters.some((chatter) => chatter.id === mine?.id && chatter.body === "MINE_ONLY")).toBe(true);
    expect(restored.threads).toEqual([]);
    expect(restored.friendIds).toEqual([]);
    expect(restored.incomingTaps).toEqual([]);
    const capped = countsByBotDay(restored.chatters);
    for (const [key, count] of capped) {
      const [botId, day] = key.split("|");
      expect(count).toBeLessThanOrEqual(dailyPostQuota(botId!, day!));
    }
    const ids = restored.chatters.map((chatter) => chatter.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("backfills only up to the daily cap and posts the next slot while the app is open", () => {
    const storage = memory();
    let clock = Date.parse("2026-06-15T02:00:00Z");
    const queued: { fn: (() => void) | null } = { fn: null };
    const backend = createLocalBackend({
      storage,
      now: () => clock,
      random: () => 0.4,
      schedule: (fn) => {
        queued.fn = fn;
        return () => {
          if (queued.fn === fn) queued.fn = null;
        };
      },
    });
    const before = backend.getSnapshot().chatters.length;
    backend.startLive();
    clock += 1;
    queued.fn?.();
    const ticked = backend.getSnapshot();
    expect(ticked.chatters).toHaveLength(before);
    expect(ticked.threads).toEqual([]);
    expect(ticked.messages).toEqual([]);
    expect(ticked.incomingTaps).toEqual([]);
    expect(ticked.friendIds).toEqual([]);

    clock += 6 * 60 * 60 * 1000;
    queued.fn?.();
    const after = backend.getSnapshot();
    expect(after.chatters.length).toBeGreaterThan(before);
    expect(after.threads).toEqual([]);
    expect(after.messages).toEqual([]);
    const capped = countsByBotDay(after.chatters);
    for (const [key, count] of capped) {
      const [botId, day] = key.split("|");
      expect(count).toBeLessThanOrEqual(dailyPostQuota(botId!, day!));
    }
    backend.stopLive();

    clock += MESSAGE_TTL_MS;
    const reloaded = createLocalBackend({
      storage,
      now: () => clock,
      random: () => 0.4,
      schedule: () => () => undefined,
    });
    const replay = countsByBotDay(reloaded.getSnapshot().chatters);
    for (const [key, count] of replay) {
      const [botId, day] = key.split("|");
      expect(count).toBeLessThanOrEqual(dailyPostQuota(botId!, day!));
    }
    expect(reloaded.getSnapshot().threads).toEqual([]);
  });
});
